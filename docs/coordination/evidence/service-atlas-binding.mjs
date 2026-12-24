// The archived walks remain measurements of the original atlas. Only this
// specific export has been checked for reuse. See BINDING38.md.
export const measured='594c54ade7035a0e808d2a01a27f6b6b89c01812b9a2ee64770321f71cd74d98';
export const verified='98bae4230c2063a88d4b4e60649f32148f1f2fdf220b9eaea224a4ed150d35fd';
export function serviceAtlasMatches(receipt,actual){
 return receipt===measured && actual===verified;
}
