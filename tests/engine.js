const vm = require('node:vm');
const {engine} = require('../build');
const context = vm.createContext({URL});
vm.runInContext(engine+'\nObject.assign(this,{readings,applications,capabilities,knowledgeGraph,discoveryPaths,monetization});',context);
module.exports = context;
