const FOLLOW = new Set("FROM WHERE ORDER GROUP HAVING LIMIT JOIN LEFT RIGHT INNER OUTER FULL CROSS UNION INTERSECT EXCEPT INTO ON SET".split(" "));

class SQLParser {
  constructor(toks){this.toks=toks.filter(t=>t.t!=='ws'&&t.t!=='comment');this.p=0;}
  peek(o=0){return this.toks[this.p+o];}
  next(){return this.toks[this.p++];}
  uv(o=0){return(this.toks[this.p+o]?.v||'').toUpperCase();}
  try_(v){if(this.uv()===v.toUpperCase()){this.p++;return true;}return false;}
  expect(v){if(this.uv()!==v.toUpperCase())throw new Error(`Expected '${v}', got '${this.peek()?.v||'<end>'}'`);return this.next();}

  stmt(){
    switch(this.uv()){
      case 'SELECT':return this.select();case 'CREATE':return this.create();
      case 'INSERT':return this.insert();case 'DROP':return this.drop_();
      case 'DELETE':return this.delete_();case 'UPDATE':return this.update_();
      default:throw new Error(`Unknown statement: '${this.peek()?.v||'<empty>'}'`);
    }
  }

  select(){
    this.expect('SELECT');const distinct=this.try_('DISTINCT');const cols=[];
    do {
      if(this.uv()==='*'){this.next();cols.push({k:'star'});continue;}
      const expr=this.expr();let alias=null;
      if(this.try_('AS'))alias=this.next().v;
      else if(this.peek()?.t==='ident'&&!FOLLOW.has(this.uv()))alias=this.next().v;
      cols.push({k:'e',expr,alias});
    } while(this.try_(','));
    let from=null;if(this.try_('FROM'))from=this.tref();
    const joins=[];
    while(true){
      let jt=null;
      if(this.uv()==='JOIN'){this.next();jt='INNER';}
      else if(['LEFT','RIGHT','INNER','OUTER','FULL','CROSS'].includes(this.uv())){
        jt=this.next().v.toUpperCase();
        if(['OUTER','INNER'].includes(this.uv()))this.next();
        if(this.uv()!=='JOIN'){this.p--;break;}this.next();
      }else break;
      const t=this.tref();this.expect('ON');const c=this.expr();joins.push({jt,t,c});
    }
    let where=null;if(this.try_('WHERE'))where=this.expr();
    let groupBy=null;if(this.uv()==='GROUP'){this.next();this.expect('BY');groupBy=[];do{groupBy.push(this.expr());}while(this.try_(','));}
    let having=null;if(this.try_('HAVING'))having=this.expr();
    let orderBy=null;
    if(this.uv()==='ORDER'){this.next();this.expect('BY');orderBy=[];
      do{const e=this.expr();const d=this.uv()==='DESC'?(this.next(),'DESC'):this.try_('ASC')?'ASC':'ASC';orderBy.push({e,d});}while(this.try_(','));}
    let limit=null,offset=null;
    if(this.try_('LIMIT')){const n1=+this.next().v;if(this.try_(',')){offset=n1;limit=+this.next().v;}else{limit=n1;if(this.try_('OFFSET'))offset=+this.next().v;}}
    return{T:'SELECT',distinct,cols,from,joins,where,groupBy,having,orderBy,limit,offset};
  }

  tref(){
    const name=this.next().v;let alias=null;
    if(this.try_('AS'))alias=this.next().v;
    else if(this.peek()?.t==='ident'&&!FOLLOW.has(this.uv())&&this.uv()!=='ON')alias=this.next().v;
    return{name,alias:alias||name};
  }

  expr(prec=0){
    let left=this.primary();
    while(true){
      if(this.uv()==='NOT'&&['IN','LIKE','BETWEEN'].includes(this.uv(1))){
        this.next();const op=this.uv();this.next();
        if(op==='IN'){this.expect('(');const v=[];if(this.uv()!==')')do{v.push(this.primary());}while(this.try_(','));this.expect(')');left={T:'not_in',left,v};}
        else if(op==='LIKE'){left={T:'not_like',left,pat:this.primary()};}
        else{const lo=this.primary();this.expect('AND');const hi=this.primary();left={T:'nbetween',left,lo,hi};}
        continue;
      }
      const op=this.bop();if(!op||op.p<prec)break;this.next();
      if(op.v==='IS'){const not=this.try_('NOT');this.expect('NULL');left={T:'is_null',e:left,not};}
      else if(op.v==='IN'){this.expect('(');const v=[];if(this.uv()!==')')do{v.push(this.primary());}while(this.try_(','));this.expect(')');left={T:'in',left,v};}
      else if(op.v==='LIKE'){left={T:'like',left,pat:this.primary()};}
      else if(op.v==='BETWEEN'){const lo=this.primary();this.expect('AND');const hi=this.primary();left={T:'between',left,lo,hi};}
      else left={T:'binop',op:op.v,left,right:this.expr(op.p+1)};
    }
    return left;
  }

  bop(){
    const v=this.uv();
    return({'OR':{v:'OR',p:1},'AND':{v:'AND',p:2},'=':{v:'=',p:4},'!=':{v:'!=',p:4},'<>':{v:'!=',p:4},'<':{v:'<',p:4},'>':{v:'>',p:4},'<=':{v:'<=',p:4},'>=':{v:'>=',p:4},'IS':{v:'IS',p:4},'IN':{v:'IN',p:4},'LIKE':{v:'LIKE',p:4},'BETWEEN':{v:'BETWEEN',p:4},'+':{v:'+',p:5},'-':{v:'-',p:5},'*':{v:'*',p:6},'/':{v:'/',p:6},'%':{v:'%',p:6},'||':{v:'||',p:5}})[v]||null;
  }

  primary(){
    const t=this.peek();if(!t)throw new Error('Unexpected end of expression');
    const v=t.v,u=v.toUpperCase();
    if(v==='('){this.next();const e=this.expr();this.expect(')');return e;}
    if(u==='NOT'){this.next();return{T:'not',e:this.primary()};}
    if(v==='-'){this.next();return{T:'neg',e:this.primary()};}
    if(t.t==='string'){this.next();return{T:'lit',val:v.slice(1,-1)};}
    if(t.t==='number'){this.next();return{T:'lit',val:parseFloat(v)};}
    if(u==='NULL'){this.next();return{T:'lit',val:null};}
    if(u==='TRUE'){this.next();return{T:'lit',val:true};}
    if(u==='FALSE'){this.next();return{T:'lit',val:false};}
    if(u==='CASE')return this.case_();
    if(['kw','fn','ident'].includes(t.t)){
      this.next();
      if(this.peek()?.v==='('){
        this.next();let args=[],star=false;
        if(this.peek()?.v==='*'){this.next();star=true;}
        else if(this.uv()!==')'){this.try_('DISTINCT');do{args.push(this.expr());}while(this.try_(','));}
        this.expect(')');return{T:'call',fn:u,args,star};
      }
      if(this.peek()?.v==='.'){this.next();if(this.peek()?.v==='*'){this.next();return{T:'tstar',tbl:v};}return{T:'col',tbl:v,col:this.next().v};}
      return{T:'col',tbl:null,col:v};
    }
    if(v==='*'){this.next();return{T:'star'};}
    throw new Error(`Unexpected token: '${v}'`);
  }

  case_(){
    this.expect('CASE');const branches=[];
    while(this.uv()==='WHEN'){this.next();const when=this.expr();this.expect('THEN');const then=this.expr();branches.push({when,then});}
    let els=null;if(this.try_('ELSE'))els=this.expr();
    this.expect('END');return{T:'case',branches,els};
  }

  create(){
    this.expect('CREATE');this.expect('TABLE');this.try_('IF');this.try_('NOT');this.try_('EXISTS');
    const name=this.next().v;this.expect('(');const cols=[];
    do{
      if(['PRIMARY','FOREIGN','UNIQUE','CHECK','INDEX','CONSTRAINT'].includes(this.uv())){while(this.peek()&&this.uv()!==','&&this.uv()!==')')this.next();continue;}
      const cname=this.next().v;const ctype=this.next().v;
      if(this.peek()?.v==='('){this.next();while(this.uv()!==')')this.next();this.next();}
      while(this.peek()&&this.uv()!==','&&this.uv()!==')')this.next();
      cols.push({name:cname,type:ctype});
    }while(this.try_(','));
    this.expect(')');return{T:'CREATE',name,cols};
  }

  insert(){
    this.expect('INSERT');this.expect('INTO');const name=this.next().v;let cols=null;
    if(this.peek()?.v==='('){this.next();cols=[];do{cols.push(this.next().v);}while(this.try_(','));this.expect(')');}
    this.expect('VALUES');const rows=[];
    do{this.expect('(');const v=[];if(this.uv()!==')')do{v.push(this.primary());}while(this.try_(','));this.expect(')');rows.push(v);}while(this.try_(','));
    return{T:'INSERT',name,cols,rows};
  }

  drop_(){this.expect('DROP');this.expect('TABLE');this.try_('IF');this.try_('EXISTS');const names=[];do{names.push(this.next().v);}while(this.try_(','));return{T:'DROP',names:names};}

  delete_(){
    this.expect('DELETE');this.expect('FROM');const name=this.next().v;
    let where=null;if(this.try_('WHERE'))where=this.expr();
    return{T:'DELETE',name,where};
  }

  update_(){
    this.expect('UPDATE');const name=this.next().v;this.expect('SET');const sets=[];
    do{const col=this.next().v;this.expect('=');const val=this.expr();sets.push({col,val});}while(this.try_(','));
    let where=null;if(this.try_('WHERE'))where=this.expr();
    return{T:'UPDATE',name,sets,where};
  }
}

export { SQLParser }
