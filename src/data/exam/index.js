// New v4 items (169). Each file is a plain JSON array so tools/verify-bank.mjs can read it
// directly with fs; keep them split by track so a diff stays readable.
import bRead from './b-read.json';
import iRead from './i-read.json';
import iListen1 from './i-listen-1.json';
import iListen2 from './i-listen-2.json';
import iListen3 from './i-listen-3.json';
import iListen4 from './i-listen-4.json';
import iListen5 from './i-listen-5.json';
import aListen1 from './a-listen-1.json';
import aListen2 from './a-listen-2.json';
import aListen3 from './a-listen-3.json';
import aListen4 from './a-listen-4.json';
import aListen5 from './a-listen-5.json';
import aRead1 from './a-read-1.json';
import aRead2 from './a-read-2.json';
import aRead3 from './a-read-3.json';
import aRead4 from './a-read-4.json';
import aRead5 from './a-read-5.json';

export const NEW_BANK = [
  ...bRead,
  ...iRead,
  ...iListen1,
  ...iListen2,
  ...iListen3,
  ...iListen4,
  ...iListen5,
  ...aListen1,
  ...aListen2,
  ...aListen3,
  ...aListen4,
  ...aListen5,
  ...aRead1,
  ...aRead2,
  ...aRead3,
  ...aRead4,
  ...aRead5,
];
