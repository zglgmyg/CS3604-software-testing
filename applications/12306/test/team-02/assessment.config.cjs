const path=require('node:path');
const original=require('./playwright.config.cjs');
module.exports={...original,testMatch:['whitebox.spec.cjs','assessment-functional.spec.cjs'],
grepInvert:/WB03|WB10/,
outputDir:path.resolve(__dirname,'../../../../.local-runtime/assessment/results'),
reporter:[['list'],['json',{outputFile:path.resolve(__dirname,'../../../../.local-runtime/assessment/results.json')}]]};
