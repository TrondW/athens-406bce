// The field of the Parthenon's gables in metres, for the carver (gables.py): the same numbers the page mounts them by.
import { plan } from '../../src/arch/parthenon.js';
import { gableField } from '../../src/arch/temple.js';
console.log(JSON.stringify(gableField(plan)));
