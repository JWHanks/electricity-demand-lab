export type Rule={default: string; values: string[]};
export type Rules=Record<string,Rule>;
export function parseChoices(search: string,rules: Rules) {
 const params=new URLSearchParams(search);const choices:Record<string,string>={};const messages:string[]=[];
 for(const [key,rule] of Object.entries(rules)){const raw=params.get(key);choices[key]=raw&&rule.values.includes(raw)?raw:rule.default;
  if(raw&&!rule.values.includes(raw))messages.push(`${key === 'geo' ? raw+' is outside this view’s archived geography coverage' : 'The requested '+key+' is unavailable'}. Showing ${choices[key]}.`);}
 return {choices,messages};
}
