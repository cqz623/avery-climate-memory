'use strict';
// Add V10.2 research presentation to the existing, reproducible static builder.
const fs=require('node:fs'),path=require('node:path'),ROOT=path.resolve(__dirname,'../..');
function adaptSimulator(html){
 if(!html.includes('V101_EXPLORER_BRIDGE_START')||html.includes('V102_EXPLORER_BRIDGE_START'))throw Error('Expected an unmodified V10.1 presentation adapter');
 const marker='\n})();\n</script>',at=html.lastIndexOf(marker);if(at<0)throw Error('Original application closure not found');
 html=html.slice(0,at)+'\n'+fs.readFileSync(path.join(ROOT,'tools/v102/explorer-bridge.js'),'utf8')+'\n'+html.slice(at);
 html=html.replace('</head>','<link rel="stylesheet" href="explorer-playback.css"><link rel="stylesheet" href="explorer-research-panel.css"><link rel="stylesheet" href="explorer-v102.css"><link rel="stylesheet" href="explorer-help.css"><link rel="stylesheet" href="explorer-candidate-labels.css"><script src="explorer-context.js"></script></head>');
 const entry='<script src="explorer-ui-v101.js"></script>';if(html.split(entry).length!==2)throw Error('Expected the existing V10.1 entry exactly once');
 return html.replace(entry,'<script src="v102-data.js"></script><script src="explorer-playback.js"></script><script src="explorer-research-panel.js"></script><script src="explorer-research.js"></script><script src="explorer-help.js"></script><script src="explorer-candidate-labels.js"></script><script src="explorer-ui-v102.js"></script>');
}
module.exports={adaptSimulator};
