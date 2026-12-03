const path=require('node:path');
const config=require('./assessment.config.cjs');
module.exports={...config,testMatch:'discovery-functional.spec.cjs',
outputDir:path.resolve(__dirname,'../../../../.local-runtime/discovery/results'),
reporter:[['list'],['json',{outputFile:path.resolve(__dirname,'../../../../.local-runtime/discovery/results.json')}]]};
