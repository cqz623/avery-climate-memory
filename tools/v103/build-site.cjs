'use strict';
// Shared visual assets only. Original page bodies, scientific records and figures
// are not reconstructed or recolored by this optional static adapter.
function adaptPage(html,filename){
 if(!['index.html','findings.html','methodology.html'].includes(filename))return html;
 if(html.includes('data-visual-edition="V10.3"'))throw Error('V10.3 presentation already applied');
 if(!html.includes('<head>')||!html.includes('</head>')||!/<body\b/.test(html))throw Error('Expected existing static page '+filename);
 return html.replace('<head>','<head><script src="scientific-palettes.js"></script>').replace('</head>','<link rel="stylesheet" href="research-instrument.css"></head>').replace(/<body\b/,'<body data-visual-edition="V10.3"');
}
module.exports={adaptPage};
