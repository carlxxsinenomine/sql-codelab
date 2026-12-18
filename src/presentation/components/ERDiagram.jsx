import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { buildRelationships, describeColumnType } from '../../application/useCases/schema.js';
import { useAppStore } from '../state/appStoreContext.js';
import { ACCENT, AMBER, BG, BORDER, MONO, MUTED, SANS, SURF, SURF2, TEXT } from '../theme.js';

const TABLE_W = 230;
const HEADER_H = 38;
const COL_ROW_H = 26;
const TABLE_PAD_B = 8;

function ERDiagram({ schema, schemaVer }) {
  const tableNames = Object.keys(schema);
  const positions = useAppStore(state => state.erDiagram.positions);
  const setTablePosition = useAppStore(state => state.setTablePosition);
  const [dragging, setDragging] = useState(null); // { tname, ox, oy }
  const containerRef = useRef(null);
  const relationships = useMemo(() => {
    void schemaVer;
    return buildRelationships(schema);
  }, [schema, schemaVer]);

  // Derive positions for current tables while preserving dragged positions
  const layout = useMemo(() => {
    void schemaVer;
    const names = Object.keys(schema);
    const cols = Math.max(2, Math.ceil(Math.sqrt(names.length)));
    const next = {};
    names.forEach((t, i) => {
      next[t] = positions[t] || { x: 60 + (i % cols) * 310, y: 60 + Math.floor(i / cols) * 320 };
    });
    return next;
  }, [schema, schemaVer, positions]);

  const onMouseDown = useCallback((e, tname) => {
    e.preventDefault();
    const rect = containerRef.current.getBoundingClientRect();
    setDragging({ tname, ox: e.clientX - rect.left - layout[tname].x, oy: e.clientY - rect.top - layout[tname].y });
  }, [layout]);

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e) => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const x = Math.max(0, e.clientX - rect.left - dragging.ox);
      const y = Math.max(0, e.clientY - rect.top - dragging.oy);
      setTablePosition(dragging.tname, { x, y });
    };
    const onUp = () => setDragging(null);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
  }, [dragging, setTablePosition]);

  function tblH(tname) { return HEADER_H + (schema[tname]?.cols.length || 0) * COL_ROW_H + TABLE_PAD_B; }

  function connPt(tname, colName, prefer) {
    const pos = layout[tname] || { x: 0, y: 0 };
    const tbl = schema[tname];
    if (!tbl) return { x: pos.x, y: pos.y };
    const colIdx = tbl.cols.indexOf(colName);
    const y = pos.y + HEADER_H + colIdx * COL_ROW_H + COL_ROW_H / 2;
    return { x: prefer === 'right' ? pos.x + TABLE_W : pos.x, y };
  }

  // Compute SVG canvas size
  const canvasW = Math.max(900, ...tableNames.map(t => (layout[t]?.x || 0) + TABLE_W + 80));
  const canvasH = Math.max(600, ...tableNames.map(t => (layout[t]?.y || 0) + tblH(t) + 80));

  const fkSet = new Set(relationships.map(r => `${r.fromTable}.${r.fromCol}`));
  const pkSet = new Set(tableNames.map(t => `${t}.id`));

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%', height: '100%', overflow: 'auto', background: BG, cursor: dragging ? 'grabbing' : 'default' }}>
      {/* SVG connection layer */}
      <svg style={{ position: 'absolute', top: 0, left: 0, width: canvasW, height: canvasH, pointerEvents: 'none', zIndex: 0 }}>
        <defs>
          {relationships.map((rel, i) => (
            <marker key={i} id={`arrow-${i}`} markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
              <polygon points="0 0, 10 3.5, 0 7" fill={rel.color} opacity="0.9"/>
            </marker>
          ))}
        </defs>
        {relationships.map((rel, i) => {
          const fp = layout[rel.fromTable], tp = layout[rel.toTable];
          if (!fp || !tp) return null;
          // Decide side based on relative position
          const fromRight = fp.x + TABLE_W / 2 < tp.x + TABLE_W / 2;
          const from = connPt(rel.fromTable, rel.fromCol, fromRight ? 'right' : 'left');
          const to = connPt(rel.toTable, rel.toCol, fromRight ? 'left' : 'right');
          const bend = Math.min(120, Math.abs(from.x - to.x) * 0.5 + 40);
          const cp1x = from.x + (fromRight ? bend : -bend);
          const cp2x = to.x + (fromRight ? -bend : bend);
          return (
            <g key={i}>
              <path d={`M${from.x},${from.y} C${cp1x},${from.y} ${cp2x},${to.y} ${to.x},${to.y}`}
                stroke={rel.color} strokeWidth={2.5} fill="none" opacity={0.85} markerEnd={`url(#arrow-${i})`}/>
              {/* FK dot */}
              <circle cx={from.x} cy={from.y} r={5} fill={rel.color} opacity={0.9}/>
              {/* PK double ring */}
              <circle cx={to.x} cy={to.y} r={7} fill="none" stroke={rel.color} strokeWidth={2} opacity={0.8}/>
              <circle cx={to.x} cy={to.y} r={3.5} fill={rel.color} opacity={0.9}/>
            </g>
          );
        })}
      </svg>

      {/* Table boxes */}
      {tableNames.map(tname => {
        const tbl = schema[tname];
        const pos = layout[tname] || { x: 0, y: 0 };
        const relColors = {};
        relationships.filter(r => r.fromTable === tname).forEach(r => { relColors[r.fromCol] = r.color; });
        const isDragging = dragging?.tname === tname;

        return (
          <div key={tname + schemaVer} style={{
            position: 'absolute', left: pos.x, top: pos.y, width: TABLE_W, zIndex: isDragging ? 100 : 1,
            borderRadius: 4, overflow: 'hidden', border: `1px solid ${isDragging ? ACCENT : BORDER}`,
            boxShadow: isDragging ? `0 8px 24px rgba(0,0,0,0.6)` : '0 2px 8px rgba(0,0,0,0.4)',
            transition: isDragging ? 'none' : 'box-shadow 0.2s',
          }}>
            {/* Header */}
            <div onMouseDown={e => onMouseDown(e, tname)}
              style={{ background: '#37373D', padding: '0 12px', height: HEADER_H, display: 'flex', alignItems: 'center', gap: 8, cursor: 'grab', userSelect: 'none', borderBottom: `1px solid ${BORDER}` }}>
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" style={{flexShrink:0}}>
                <rect x="1" y="2" width="14" height="12" rx="1" stroke={ACCENT} strokeWidth="1.4" fill="none"/>
                <line x1="1" y1="6" x2="15" y2="6" stroke={ACCENT} strokeWidth="1"/>
                <line x1="5" y1="2" x2="5" y2="14" stroke={ACCENT} strokeWidth="1"/>
              </svg>
              <span style={{ fontSize: 12, fontWeight: 600, color: TEXT, fontFamily: MONO }}>{tname}</span>
              <span style={{ marginLeft: 'auto', fontSize: 10, color: MUTED, fontFamily: MONO }}>{tbl.rows.length} rows</span>
            </div>
            {/* Column rows */}
            {tbl.cols.map((col, ci) => {
              const isFK = fkSet.has(`${tname}.${col}`);
              const isPK = pkSet.has(`${tname}.${col}`);
              const colColor = isPK ? AMBER : isFK ? (relColors[col] || '#3B82F6') : '#7D8590';
              const colType = describeColumnType(tbl, col, ci);
              return (
                <div key={col} style={{
                  display: 'flex', alignItems: 'center', gap: 7, padding: `0 10px`,
                  height: COL_ROW_H, background: ci % 2 === 0 ? SURF : SURF2,
                  borderTop: `1px solid ${BORDER}`,
                }}>
                  <span style={{ fontSize: 9, color: colColor, lineHeight: 1, flexShrink: 0, fontFamily: MONO, fontWeight: 700, minWidth: 16 }}>
                    {isPK ? 'PK' : isFK ? 'FK' : ''}
                  </span>
                  <span style={{ fontSize: 11, fontFamily: MONO, color: isPK ? ACCENT : isFK ? (relColors[col] || ACCENT) : TEXT, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', textAlign: 'left' }}>{col}</span>
                  <span style={{ fontSize: 10, fontFamily: MONO, color: MUTED, flexShrink: 0, textAlign: 'right' }}>{colType}</span>
                </div>
              );
            })}
            <div style={{ height: TABLE_PAD_B, background: SURF }}/>
          </div>
        );
      })}

      {/* Legend */}
      <div style={{ position: 'fixed', bottom: 32, right: 24, background: SURF2, border: `1px solid ${BORDER}`, borderRadius: 4, padding: '10px 14px', zIndex: 200, minWidth: 160 }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8, fontFamily: SANS }}>Legend</div>
        {[{ label: 'Primary Key', color: ACCENT, tag: 'PK' }, { label: 'Foreign Key', color: AMBER, tag: 'FK' }, { label: 'Column', color: MUTED, tag: '' }].map(l => (
          <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5 }}>
            <span style={{ fontSize: 9, fontFamily: MONO, fontWeight: 700, color: l.color, minWidth: 18 }}>{l.tag}</span>
            <span style={{ fontSize: 11, fontFamily: MONO, color: l.color }}>{l.label}</span>
          </div>
        ))}
        <div style={{ borderTop: `1px solid ${BORDER}`, marginTop: 8, paddingTop: 8 }}>
          {relationships.map((rel, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <div style={{ width: 18, height: 2, background: rel.color, borderRadius: 1, flexShrink: 0 }}/>
              <span style={{ fontSize: 10, fontFamily: MONO, color: TEXT }}>{rel.fromTable}.{rel.fromCol} → {rel.toTable}</span>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 6, fontSize: 10, color: MUTED, fontFamily: SANS }}>Drag tables to reposition</div>
      </div>
    </div>
  );
}

export { ERDiagram };
