import * as lab from '../src/index.js';

export const profiles = { 'EAN-13':lab.ean13, 'UPC-A':lab.upca, Luhn:lab.luhn, Verhoeff:lab.verhoeff, Damm:lab.damm };
export const samples = { 'EAN-13':'4006381333931','UPC-A':'036000291452',Luhn:'0000000000000018',Verhoeff:'2363',Damm:'5724' };
export const mutations = { single:'Single substitution', adjacent:'Adjacent swap', nonAdjacent:'Non-adjacent swap', double:'Double substitution', insert:'Insertion', delete:'Deletion' };
export const tools = {
  validate:['Validate','Check a complete identifier and follow the calculation behind its final digit.','Validate number'],
  generate:['Generate','Calculate the check digit for a synthetic payload.','Generate number'],
  mutate:['Mutation trials','Introduce typing errors and measure which ones the algorithm catches.','Run trials'],
  counter:['Counterexamples','Search for changed numbers that still pass validation.','Search edits'],
  recover:['Missing digits','Replace one to four digits with question marks to find every valid completion.','Recover digits'],
  correct:['Possible repairs','Explore one-edit repairs for an invalid number. Several answers can fit.','Find repairs'],
  analyze:['Error analysis','Compare two calculations to see exactly why an edit passes or fails.','Compare numbers'],
  heat:['Swap heatmap','Measure which neighboring digit pairs can trade places undetected.','Map swaps'],
  benchmark:['Benchmark','Apply the same seeded edits to eleven shared payload digits across all five algorithms.','Run benchmark'],
  optimize:['Weight design','Rank all 81 alternating weight pairs by their theoretical detection rates.','Compare weights']
};

export function execute(key, d, onProgress) {
  if (!Object.hasOwn(tools,key)) throw new Error('Unknown instrument.');
  if (!['benchmark','optimize'].includes(key) && d.algorithm!=='Custom' && !Object.hasOwn(profiles,d.algorithm)) throw new Error('Unknown algorithm.');
  let alg = d.algorithm === 'Custom' ? lab.createCustomChecksum(Number(d.a), Number(d.b)) : profiles[d.algorithm];
  if(d.profileLength && ['Luhn','Damm','Verhoeff'].includes(d.algorithm)){
    const length=Number(d.profileLength);
    if(!Number.isInteger(length)||length<2||length>64)throw new RangeError('Choose a complete length from 2 to 64.');
    alg=({Luhn:lab.createLuhn,Damm:lab.createDamm,Verhoeff:lab.createVerhoeff})[d.algorithm](length);
  }
  const n = d.number;
  if(typeof n==='string'&&n.length>(key==='heat'?65000:64))throw new RangeError('Input exceeds the laboratory limit.');
  if (key === 'validate') {
    const status = alg.validate(n);
    return { status, trace:status.reason === 'format' ? null : alg.explain(n.slice(0,-1)) };
  }
  if (key === 'generate') return alg.explain(n);
  if (key === 'recover') return lab.recoverDigits(alg,n);
  if (key === 'correct') return lab.suggestCorrections(alg,n);
  if (key === 'analyze') return lab.analyzeError(alg,n,d.modified);
  if (key === 'heat') return lab.adjacentHeatmap(alg,n.trim().split(/\s+/));
  if (key === 'benchmark') return lab.benchmarkAlgorithms({seed:Number(d.seed),cases:Number(d.cases)});
  if (key === 'optimize') return lab.optimizeWeights({length:Number(d.length),scope:d.scope,objective:d.objective});
  const types = d.type === 'all' ? lab.errorTypes : [d.type];
  if (key === 'counter') return lab.findCounterexamples(alg,n,{types,mode:d.mode,seed:Number(d.seed ?? 1),sampleSize:Number(d.count ?? 100)});
  if(!['manual','random','exhaustive'].includes(d.mode))throw new Error('Unknown search mode.');
  const start=performance.now(), limit=Number(d.budget??25000);
  if(!Number.isSafeInteger(limit)||limit<1||limit>25000)throw new Error('Trial budget must be from 1 to 25000.');
  const base=d.region==='payload'?n.slice(0,-1):n;
  if(!alg.validate(n).valid)throw new Error('Start with a format- and checksum-valid synthetic number.');
  let edits;
  if (d.mode === 'manual') {
    if (!/^\d+(,\s*\d+)*$/.test(d.positions)) throw new Error('Enter positions as integers separated by commas.');
    edits = [{type:d.type,positions:d.positions.split(',').map(Number),digits:d.digits}];
    if(d.region==='payload')lab.applyMutation(base,edits[0]);
  } else if (d.mode === 'random') {
    if(Number(d.count)>limit)throw new Error('Sample size exceeds the trial budget.');
    edits = lab.sampleMutations(base,Number(d.count),types,lab.seededRandom(Number(d.seed)));
  } else edits = lab.enumerateMutations(base,types);
  const unique=new Set(),rows=[];let count=0;
  const report = lab.runExperiment(alg,n,edits,{includeTrials:d.mode === 'manual',maxTrials:limit,onTrial(trial){
    unique.add(trial.modified);
    if(rows.length<200)rows.push(trial);
    if(++count%1000===0)onProgress?.(count);
  }});
  report.rows=rows;report.unique=unique.size;report.elapsedMs=performance.now()-start;
  report.config={mode:d.mode,type:d.type,region:d.region??'complete',budget:limit,seed:d.mode==='random'?Number(d.seed):null};
  if(rows.length)report.analysis=lab.analyzeError(alg,n,rows[0].modified);
  return report;
}
