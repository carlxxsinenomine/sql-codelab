import { tokenize } from './tokenizer.js'
import { SQLParser } from './parser.js'

class Database {
  constructor(){this.tables={};this.seed();}
  seed(){
    this.tables={
      departments:{cols:['id','name','location'],rows:[[1,'Engineering','Floor 3'],[2,'Marketing','Floor 2'],[3,'Finance','Floor 1'],[4,'HR','Floor 2'],[5,'Operations','Floor 4']]},
      employees:{cols:['id','name','department_id','salary','hire_date'],rows:[[1,'Alice Chen',1,95000,'2020-03-15'],[2,'Bob Smith',2,72000,'2019-07-22'],[3,'Carol White',1,110000,'2018-01-10'],[4,'David Kim',3,88000,'2021-05-30'],[5,'Eva Martinez',4,65000,'2022-02-14'],[6,'Frank Johnson',1,102000,'2017-09-01'],[7,'Grace Lee',2,78000,'2020-11-18'],[8,'Henry Wilson',5,91000,'2019-03-25'],[9,'Iris Brown',3,85000,'2021-08-12'],[10,'Jake Davis',1,98000,'2020-06-07']]},
      products:{cols:['id','name','category','price','stock'],rows:[[1,'Laptop Pro','Electronics',1299.99,45],[2,'Wireless Mouse','Electronics',29.99,200],[3,'Office Chair','Furniture',349.99,30],[4,'Standing Desk','Furniture',599.99,15],[5,'Notebook Pack','Stationery',12.99,500],[6,'Pen Set','Stationery',8.99,800],[7,'Monitor 4K','Electronics',449.99,60],[8,'Headphones','Electronics',199.99,90],[9,'Bookshelf','Furniture',229.99,20],[10,'Whiteboard','Office',89.99,40]]},
      orders:{cols:['id','product_id','quantity','total','order_date'],rows:[[1,1,2,2599.98,'2024-01-15'],[2,3,1,349.99,'2024-01-20'],[3,2,5,149.95,'2024-02-01'],[4,7,1,449.99,'2024-02-14'],[5,5,10,129.90,'2024-02-28'],[6,8,3,599.97,'2024-03-10'],[7,1,1,1299.99,'2024-03-15'],[8,4,2,1199.98,'2024-03-20'],[9,6,20,179.80,'2024-04-01'],[10,7,2,899.98,'2024-04-10']]}
    };
  }

  exportTables(){
    return JSON.parse(JSON.stringify(this.tables));
  }

  importTables(tables){
    if(!tables||typeof tables!=='object'||Array.isArray(tables)){
      throw new Error('Invalid database snapshot');
    }
    this.tables=JSON.parse(JSON.stringify(tables));
  }

  run(sql){
    return sql.split(';').map(s=>s.trim()).filter(Boolean).map(s=>{
      const ast=new SQLParser(tokenize(s)).stmt();return this.exec(ast);
    });
  }

  exec(ast){
    switch(ast.T){
      case 'SELECT':return this.select(ast);case 'CREATE':return this.create(ast);
      case 'INSERT':return this.insert(ast);case 'DROP':return this.drop(ast);
      case 'DELETE':return this.del(ast);case 'UPDATE':return this.upd(ast);
      default:throw new Error(`Unknown: ${ast.T}`);
    }
  }

  _tbl(n){const t=this.tables[n.toLowerCase()];if(!t)throw new Error(`Table '${n}' not found. Tables: ${Object.keys(this.tables).join(', ')}`);return t;}
  _obj(tbl,alias,row){const o={};tbl.cols.forEach((c,i)=>o[`${alias}.${c}`]=row[i]);return o;}
  _col(row,tbl,col){
    const cl=col.toLowerCase();
    if(tbl){for(const k of Object.keys(row)){if(k.toLowerCase()===`${tbl.toLowerCase()}.${cl}`)return row[k];}return null;}
    for(const k of Object.keys(row)){const p=k.split('.');if(p[p.length-1].toLowerCase()===cl)return row[k];}
    return null;
  }

  ev(x,row,grp=null){
    if(!x)return null;
    switch(x.T){
      case 'lit':return x.val;
      case 'col':return this._col(row,x.tbl,x.col);
      case 'star':case 'tstar':return null;
      case 'not':return!this.ev(x.e,row,grp);
      case 'neg':return-(+this.ev(x.e,row,grp)||0);
      case 'is_null':{const v=this.ev(x.e,row,grp),n=v==null;return x.not?!n:n;}
      case 'in':{const lv=this.ev(x.left,row,grp);return x.v.some(v=>this.ev(v,row,grp)==lv);}
      case 'not_in':{const lv=this.ev(x.left,row,grp);return!x.v.some(v=>this.ev(v,row,grp)==lv);}
      case 'like':{const s=String(this.ev(x.left,row,grp)??''),p=String(this.ev(x.pat,row,grp)??'');return new RegExp('^'+p.replace(/[.+?^${}()|[\]\\]/g,'\\$&').replace(/%/g,'.*').replace(/_/g,'.')+'$','i').test(s);}
      case 'not_like':{const s=String(this.ev(x.left,row,grp)??''),p=String(this.ev(x.pat,row,grp)??'');return!new RegExp('^'+p.replace(/[.+?^${}()|[\]\\]/g,'\\$&').replace(/%/g,'.*').replace(/_/g,'.')+'$','i').test(s);}
      case 'between':{const v=this.ev(x.left,row,grp);return v>=this.ev(x.lo,row,grp)&&v<=this.ev(x.hi,row,grp);}
      case 'nbetween':{const v=this.ev(x.left,row,grp);return v<this.ev(x.lo,row,grp)||v>this.ev(x.hi,row,grp);}
      case 'case':{for(const{when,then}of x.branches)if(this.ev(when,row,grp))return this.ev(then,row,grp);return x.els?this.ev(x.els,row,grp):null;}
      case 'binop':{
        const l=this.ev(x.left,row,grp),r=this.ev(x.right,row,grp);
        switch(x.op){
          case '=':return l==r;case '!=':return l!=r;case '<':return l<r;case '>':return l>r;case '<=':return l<=r;case '>=':return l>=r;
          case 'AND':return!!l&&!!r;case 'OR':return!!l||!!r;
          case '+':return(+l||0)+(+r||0);case '-':return(+l||0)-(+r||0);case '*':return(+l||0)*(+r||0);case '/':return+r?((+l||0)/(+r)):null;case '%':return(+l||0)%(+r||0);
          case '||':return`${l??''}${r??''}`;default:return null;
        }
      }
      case 'call':{
        const fn=x.fn,rows=grp||[row],g=(r)=>this.ev(x.args[0],r,null);
        switch(fn){
          case 'COUNT':return x.star?rows.length:rows.filter(r=>g(r)!=null).length;
          case 'SUM':return rows.reduce((a,r)=>a+(+g(r)||0),0);
          case 'AVG':{const vs=rows.map(r=>+g(r)).filter(v=>!isNaN(v));return vs.length?vs.reduce((a,b)=>a+b,0)/vs.length:null;}
          case 'MIN':{const vs=rows.map(r=>g(r)).filter(v=>v!=null);return vs.length?vs.reduce((a,b)=>a<b?a:b):null;}
          case 'MAX':{const vs=rows.map(r=>g(r)).filter(v=>v!=null);return vs.length?vs.reduce((a,b)=>a>b?a:b):null;}
          case 'UPPER':return String(this.ev(x.args[0],row,grp)??'').toUpperCase();
          case 'LOWER':return String(this.ev(x.args[0],row,grp)??'').toLowerCase();
          case 'LENGTH':return String(this.ev(x.args[0],row,grp)??'').length;
          case 'TRIM':return String(this.ev(x.args[0],row,grp)??'').trim();
          case 'ROUND':{const v=+this.ev(x.args[0],row,grp)||0;const d=x.args[1]?+this.ev(x.args[1],row,grp):0;return parseFloat(v.toFixed(d));}
          case 'ABS':return Math.abs(+this.ev(x.args[0],row,grp)||0);
          case 'FLOOR':return Math.floor(+this.ev(x.args[0],row,grp)||0);
          case 'CEIL':return Math.ceil(+this.ev(x.args[0],row,grp)||0);
          case 'CONCAT':return x.args.map(a=>String(this.ev(a,row,grp)??'')).join('');
          case 'COALESCE':{for(const a of x.args){const v=this.ev(a,row,grp);if(v!=null)return v;}return null;}
          case 'SUBSTR':case 'SUBSTRING':{const s=String(this.ev(x.args[0],row,grp)??'');const st=(+this.ev(x.args[1],row,grp)||1)-1;const l=x.args[2]?+this.ev(x.args[2],row,grp):undefined;return l!=null?s.substr(st,l):s.substr(st);}
          case 'REPLACE':{const s=String(this.ev(x.args[0],row,grp)??'');return s.split(String(this.ev(x.args[1],row,grp)??'')).join(String(this.ev(x.args[2],row,grp)??''));}
          case 'NOW':return new Date().toISOString().slice(0,19);
          case 'YEAR':return new Date(this.ev(x.args[0],row,grp)).getFullYear();
          case 'MONTH':return new Date(this.ev(x.args[0],row,grp)).getMonth()+1;
          case 'DAY':return new Date(this.ev(x.args[0],row,grp)).getDate();
          case 'NULLIF':{const a=this.ev(x.args[0],row,grp),b=this.ev(x.args[1],row,grp);return a==b?null:a;}
          case 'ISNULL':case 'NVL':{const v=this.ev(x.args[0],row,grp);return v==null?this.ev(x.args[1],row,grp):v;}
          default:return null;
        }
      }
      default:return null;
    }
  }

  select(ast){
    let rows=[{}];
    if(ast.from){const tbl=this._tbl(ast.from.name);rows=tbl.rows.map(r=>this._obj(tbl,ast.from.alias,r));}
    for(const j of(ast.joins||[])){
      const tbl=this._tbl(j.t.name);const jr=tbl.rows.map(r=>this._obj(tbl,j.t.alias,r));const nr=[];
      for(const lr of rows){let hit=false;for(const rr of jr){const c={...lr,...rr};if(this.ev(j.c,c)){nr.push(c);hit=true;}}
        if(!hit&&j.jt==='LEFT'){const nr2={};tbl.cols.forEach(c=>nr2[`${j.t.alias}.${c}`]=null);nr.push({...lr,...nr2});}}
      rows=nr;
    }
    if(ast.where)rows=rows.filter(r=>this.ev(ast.where,r));
    if(ast.groupBy){
      const g=new Map();
      for(const row of rows){const k=ast.groupBy.map(e=>JSON.stringify(this.ev(e,row))).join('\0');if(!g.has(k))g.set(k,{rep:row,rows:[]});g.get(k).rows.push(row);}
      rows=Array.from(g.values()).map(gr=>({...gr.rep,_grp:gr.rows}));
    }
    if(ast.having)rows=rows.filter(r=>this.ev(ast.having,r,r._grp||null));

    const isStar=ast.cols.length===1&&ast.cols[0].k==='star';
    let colNames,projected;
    if(isStar){
      const fr=rows[0]||{};const allK=Object.keys(fr).filter(k=>k!=='_grp');
      const seen=new Set(),cols=[];
      for(const k of allK){const n=k.includes('.')?k.split('.')[1]:k;if(!seen.has(n)){seen.add(n);cols.push({n,k});}}
      colNames=cols.map(c=>c.n);projected=rows.map(r=>cols.map(c=>r[c.k]??null));
    }else{
      colNames=ast.cols.map((col,i)=>{
        if(col.k==='star')return'*';if(col.alias)return col.alias;const e=col.expr;
        if(e.T==='col')return e.col;if(e.T==='call')return`${e.fn}(${e.star?'*':e.args.map(a=>a.T==='col'?a.col:'?').join(',')})`;
        if(e.T==='binop')return`expr${i+1}`;return`col${i+1}`;
      });
      projected=rows.map(r=>{const grp=r._grp||null;return ast.cols.map(col=>{if(col.k==='star')return null;return this.ev(col.expr,r,grp);});});
    }
    if(ast.distinct){const seen=new Set();projected=projected.filter(r=>{const k=JSON.stringify(r);if(seen.has(k))return false;seen.add(k);return true;});}
    if(ast.orderBy){
      const cm={};colNames.forEach((n,i)=>cm[n.toLowerCase()]=i);
      projected.sort((a,b)=>{
        for(const{e,d}of ast.orderBy){
          let av,bv;
          if(e.T==='lit'&&typeof e.val==='number'){av=a[e.val-1];bv=b[e.val-1];}
          else if(e.T==='col'){const idx=cm[e.col.toLowerCase()]??-1;av=idx>=0?a[idx]:null;bv=idx>=0?b[idx]:null;}
          else{av=null;bv=null;}
          let cmp;
          if(av==null)cmp=bv==null?0:1;else if(bv==null)cmp=-1;
          else if(typeof av==='string')cmp=av.localeCompare(bv);else cmp=av<bv?-1:av>bv?1:0;
          if(cmp!==0)return d==='DESC'?-cmp:cmp;
        }
        return 0;
      });
    }
    const off=ast.offset||0;
    if(ast.limit!=null)projected=projected.slice(off,off+ast.limit);else if(off>0)projected=projected.slice(off);
    return{kind:'rows',cols:colNames,rows:projected};
  }

  create(ast){const k=ast.name.toLowerCase();if(this.tables[k])throw new Error(`Table '${ast.name}' already exists`);this.tables[k]={cols:ast.cols.map(c=>c.name),rows:[]};return{kind:'msg',msg:`✓ Table '${ast.name}' created (${ast.cols.length} columns)`};}
  insert(ast){
    const tbl=this._tbl(ast.name);
    for(const ve of ast.rows){
      const vals=ve.map(e=>this.ev(e,{}));let row;
      if(ast.cols){row=new Array(tbl.cols.length).fill(null);ast.cols.forEach((c,i)=>{const idx=tbl.cols.findIndex(tc=>tc.toLowerCase()===c.toLowerCase());if(idx>=0)row[idx]=vals[i];});}
      else row=vals;tbl.rows.push(row);
    }
    return{kind:'msg',msg:`✓ ${ast.rows.length} row(s) inserted into '${ast.name}'`};
  }
  drop(ast){const names=ast.names||[ast.name];const dropped=[];for(const name of names){const k=Object.keys(this.tables).find(k=>k.toLowerCase()===name.toLowerCase());if(k){delete this.tables[k];dropped.push(name);}}return{kind:'msg',msg:`✓ Table(s) '${dropped.join(', ')}' dropped`};};
  del(ast){
    const tbl=this._tbl(ast.name);const before=tbl.rows.length;
    if(ast.where){tbl.rows=tbl.rows.filter(r=>{const o={};tbl.cols.forEach((c,i)=>o[c]=r[i]);return!this.ev(ast.where,o);});}else tbl.rows=[];
    return{kind:'msg',msg:`✓ ${before-tbl.rows.length} row(s) deleted from '${ast.name}'`};
  }
  upd(ast){
    const tbl=this._tbl(ast.name);let cnt=0;
    tbl.rows=tbl.rows.map(r=>{const o={};tbl.cols.forEach((c,i)=>o[c]=r[i]);
      if(!ast.where||this.ev(ast.where,o)){const nr=[...r];ast.sets.forEach(({col,val})=>{const idx=tbl.cols.findIndex(c=>c.toLowerCase()===col.toLowerCase());if(idx>=0)nr[idx]=this.ev(val,o);});cnt++;return nr;}
      return r;});
    return{kind:'msg',msg:`✓ ${cnt} row(s) updated in '${ast.name}'`};
  }
}

export { Database }
