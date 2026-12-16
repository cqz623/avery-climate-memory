'use strict';
// Additive V10.1 static adapter; all original inline code and V10.0 assets remain.
const fs=require('node:fs'),path=require('node:path');
const ROOT=path.resolve(__dirname,'../..');
function adaptSimulator(html){
 if(html.includes('V101_EXPLORER_BRIDGE_START'))throw Error('V10.1 bridge already installed');
 const marker='\n})();\n</script>',at=html.lastIndexOf(marker);if(at<0)throw Error('Original viewer closure not found');
 html=html.slice(0,at)+'\n'+fs.readFileSync(path.join(ROOT,'tools/v101/explorer-bridge.js'),'utf8')+'\n'+html.slice(at);
 html=html.replace('</head>','<link rel="stylesheet" href="explorer-v101.css"><link rel="stylesheet" href="explorer-spatial.css"><link rel="stylesheet" href="explorer-temporal.css"></head>');
 html=html.replace('<script src="explorer-ui.js"></script>','<script src="v101-data.js"></script><script src="explorer-forcing.js"></script><script src="explorer-spatial.js"></script><script src="explorer-temporal.js"></script><script src="explorer-ui-v101.js"></script>');
 return html;
}
module.exports={adaptSimulator};
