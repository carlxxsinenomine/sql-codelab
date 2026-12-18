function getChartConfig(cols, rows) {
  if(!cols?.length||!rows?.length)return null;
  const numIdx=[],strIdx=[];
  cols.forEach((col,i)=>{
    const samp=rows.slice(0,10).map(r=>r[i]).filter(v=>v!=null);
    if(samp.length&&samp.every(v=>!isNaN(+v)))numIdx.push(i);else strIdx.push(i);
  });
  if(!numIdx.length)return null;
  const labelIdx=strIdx[0]??-1;
  return{
    data:rows.map((row,ri)=>{
      const item={_lbl:labelIdx>=0?String(row[labelIdx]??''):`Row ${ri+1}`};
      numIdx.forEach(i=>{item[cols[i]]=parseFloat(row[i])||0;});return item;
    }),
    numCols:numIdx.map(i=>cols[i]),
  };
}

export { getChartConfig }
