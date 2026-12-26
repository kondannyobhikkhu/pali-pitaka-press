// The switch at the top of report.html: restored, or as VRI prints it.
{
  const s=document.getElementById('sheet'),a=document.getElementById('on'),b=document.getElementById('off');const f=o=>{s.classList.toggle('off',o);a.setAttribute('aria-pressed',!o);b.setAttribute('aria-pressed',o)};a.onclick=()=>f(false);b.onclick=()=>f(true)}
