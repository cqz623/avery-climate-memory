'use strict';
// Layout-only static asset. V10.3 data, palette and document assets remain intact.
function adaptPage(html,filename){
 if(filename!=='index.html')return html;
 if(html.includes('href="layout-refinement.css"'))throw Error('V10.3.1 layout already applied');
 if(!html.includes('</head>'))throw Error('Expected static index head');
 return html.replace('</head>','<link rel="stylesheet" href="layout-refinement.css"></head>');
}
module.exports={adaptPage};
