export type ServicePage={readonly modelId:string;readonly model:string;readonly brand:string;readonly family:string;readonly parent:string;readonly pathname:string;readonly filename:string;readonly title:string;readonly description:string;readonly guideSlugs:readonly string[];readonly publishedAt:string};
export const SERVICE_PUBLISHED_DATE:string;
export const servicePages:readonly ServicePage[];
export function serviceForGuide(guide:{slug:string;family:string;model:string}):ServicePage|undefined;
