// Extract running functions at build time. No stand-in code in the page.
const prettier=require('prettier');
function grab(input,name){
  const start=input.indexOf('function '+name+'(');
  if(start<0)throw Error('Source not found: '+name);
  let first=input.indexOf('{',start),depth=0;
  for(let i=first;i<input.length;i++){
    if(input[i]==='{')depth++;
    if(input[i]==='}'&&!--depth)return input.slice(start,i+1)
  }
  throw Error(name)
}
module.exports=read=>{
  const segments=[
    ['ornaments.js',['garland','windLights','stringBulbs','light']],
    ['tree.js',['mesh','pin']],
    ['aurora.js',['paintAurora','blueVeil','greenVeil']],
    ['camera.js',['turnStar','theme','reset']]
  ];
  return segments.map(([file,methods])=>{
    const txt=methods.map(name=>grab(read(file),name)).join('\n\n');
    const s=prettier.format(txt,{parser:'babel',printWidth:42,singleQuote:true,trailingComma:'none'});
    const escape=x=>x.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    const compact=s.replace(/function (\w+)\(\n([\w,\s\n]+)\) \{/g,(_,name,params)=>'function '+name+'('+params.trim().replace(/\s+/g,' ')+') {');
    const colored=escape(compact).replace(/\b(function|const|let|return|for|of|if|new|else|true|false)\b|\b([a-zA-Z_]\w*)\b(?=\()|\b(\d+(?:\.\d+)?)\b/g,(v,key,fn,num)=>'<span class="'+(key?'kw':fn?'fn':'num')+'">'+v+'</span>');
    return '<code data-file="'+file+'">'+colored+'</code>'
  }).join('')
}
