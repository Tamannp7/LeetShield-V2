import crypto from 'node:crypto';

// Lexical, not semantic, comparison. Preserve literals, token boundaries,
// Python indentation and line breaks that can be significant in JavaScript.
const lexer = /(?:u8|u|U|L)?R"([^\s()\\]{0,16})\([\s\S]*?\)\1"|(?:[rRuUbBfF]{0,2})?(?:"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|`(?:\\[\s\S]|[^`\\])*`)|\/\*[\s\S]*?\*\/|\/\/[^\n]*|#[^\n]*|\r?\n|[^\S\r\n]+|[A-Za-z_$][\w$]*|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|>>>=|===|!==|\*\*=|\/\/=|<<=|>>=|=>|\+\+|--|==|!=|<=|>=|&&|\|\||<<|>>>|>>|\+=|-=|\*=|\/=|%=|\*\*|::|->|\?\?|\?\.|[^\s]/g;
export function normalizeLanguage(language: string): string {
 const l=language.trim().toLowerCase().replace(/\s+/g,'');
 return ({'c++':'cpp','c#':'csharp','python3':'python','py':'python','js':'javascript','ts':'typescript'} as Record<string,string>)[l]||l;
}
export function normalizeCode(source: string, language: string): string {
 const lang=normalizeLanguage(language);
 const python=lang==='python';
 const js=['javascript','typescript','go','swift','kotlin','scala'].includes(lang);
 // Unknown languages are compared conservatively, without stripping syntax.
 if (!python && !js && !['cpp','c','java','csharp','go','rust','kotlin','swift','scala','dart','php'].includes(lang))
   return JSON.stringify([source.replace(/\r\n/g,'\n')]);
 // Avoid false exact matches for JS regex literal/ASI edge cases and unknown
 // syntax that needs a full parser. Conservative raw comparison is preferable.
 if(['javascript','typescript'].includes(lang)&&/(^|[=(,:;!&|?])\s*\/(?![/*])/.test(source))return JSON.stringify([source.replace(/\r\n/g,'\n')]);
 const tokens:string[]=[];
 let atLineStart=true, indent=0, depth=0, lineHadToken=false;
 // Use language-appropriate comments; Python's // is floor division.
 const pattern = python ? new RegExp(lexer.source.replace('|\\/\\/[^\\n]*','').replace('|\\/\\*[\\s\\S]*?\\*\\/',''), 'g') : new RegExp(lexer.source.replace('|#[^\\n]*',''), 'g');
 for(const m of source.replace(/\r\n/g,'\n').matchAll(pattern)){
   const t=m[0];
   if(t==='\n'){
     if(python && depth===0 && lineHadToken) tokens.push('<NL>');
     if(js && lineHadToken && !['{',';'].includes(tokens.at(-1)||'')) tokens.push('<NL>');
     if(['cpp','c'].includes(lang)&&tokens.includes('#')&&lineHadToken)tokens.push('<NL>');
     atLineStart=true;indent=0;lineHadToken=false;continue;
   }
   if(/^[\t ]+$/.test(t)){if(atLineStart) for(const c of t) indent=c==='\t'?indent+8-indent%8:indent+1;continue;}
   if((python&&t.startsWith('#'))||(!python&&(t.startsWith('//')||t.startsWith('/*')))) {
      if(js&&t.includes('\n')&&lineHadToken){tokens.push('<NL>');atLineStart=true;lineHadToken=false;}
      continue;
   }
   if(python&&atLineStart&&depth===0)tokens.push('<INDENT:'+indent+'>');
   if(python){if(['(','[','{'].includes(t))depth++;if([')',']','}'].includes(t))depth=Math.max(0,depth-1);}
   tokens.push(t);atLineStart=false;lineHadToken=true;
 }
 // Preserve JS line terminators conservatively, but ignore trailing newlines.
 while(tokens[tokens.length-1]==='<NL>')tokens.pop();
 return JSON.stringify(tokens);
}
export function normalizedTokens(code: string): string[] {
 try {const t=JSON.parse(code);return Array.isArray(t)&&t.every(x=>typeof x==='string')?t:[];} catch{return [];}
}
export function hashNormalizedCode(code:string):string {return crypto.createHash('sha256').update(code).digest('hex');}
