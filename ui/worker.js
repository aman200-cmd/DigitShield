import { execute } from './instruments.js';
self.onmessage = ({data}) => {
  try { self.postMessage({value:execute(data.key,data.values,count=>self.postMessage({progress:count}))}); }
  catch(error) { self.postMessage({error:error.message}); }
};
