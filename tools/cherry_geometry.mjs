// Attachment coordinates shared by the OBJ exporter and persistent mesh reinforcements.
export function cherryGeometry(variant) {
  const height=[16,18.5,14.5][variant], lean=[1.5,-1.8,.8][variant], crown=[4.8,5.5,4.3][variant];
  const branches=[[0,5,0,-3,9,-1],[0,6,.1,3,10,1],[.15,8,0,-2,12,2],[.25,8,0,2,13,-2],[lean,10,.2,lean-3,13,1],[lean,10,.2,lean+3,14,0],[lean*1.1,11,0,lean*1.1,15,2]];
  return {height,lean,crown,branches};
}
