// Browser-compatible lexical engine mirrored from backend; parity tested. No code is executed or transmitted.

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
const KEYWORDS = new Set([
  'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'break', 'continue',
  'return', 'class', 'struct', 'def', 'function', 'const', 'let', 'var',
  'int', 'long', 'double', 'float', 'bool', 'boolean', 'string', 'void',
  'public', 'private', 'protected', 'static', 'new', 'try', 'catch', 'throw',
  'import', 'from', 'export', 'true', 'false', 'null', 'None', 'in', 'of',
]);

function tokenize(code: string): string[] {
  const names = new Map<string, string>();
  return normalizedTokens(code).map(tok => {
    if (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(tok) && !KEYWORDS.has(tok)) {
      if (!names.has(tok)) names.set(tok, 'ID'+names.size);
      return names.get(tok)!;
    }
    return tok;
  });
}

export function compareNormalized(a: string, b: string): number {
  return a === b ? 100 : Math.min(99, Math.round(diceCoefficient(tokenize(a), tokenize(b))*100));
}

function buildBigrams(tokens: string[]): Map<string, number> {
  const map = new Map<string, number>();
  for (let i = 0; i < tokens.length - 1; i++) {
    const key = `${tokens[i]}|${tokens[i + 1]}`;
    map.set(key, (map.get(key) || 0) + 1);
  }
  return map;
}

function diceCoefficient(tokensA: string[], tokensB: string[]): number {
  if (tokensA.length < 2 || tokensB.length < 2) {
    return tokensA.join(' ') === tokensB.join(' ') ? 1 : 0;
  }
  const bigramsA = buildBigrams(tokensA);
  const bigramsB = buildBigrams(tokensB);

  let intersection = 0;
  for (const [key, countA] of bigramsA.entries()) {
    const countB = bigramsB.get(key) || 0;
    intersection += Math.min(countA, countB);
  }

  const total = tokensA.length - 1 + (tokensB.length - 1);
  return total > 0 ? (2 * intersection) / total : 0;
}


export function compareCodePair(reference:string,current:string,language:string){
 if(!reference.trim()||!current.trim()||normalizeLanguage(language)==='unknown')throw Error('Enter two non-empty submissions and a language.');
 if(reference.length>30000||current.length>30000)throw Error('Demo limit is 30,000 characters per snippet.');
 const score=compareNormalized(normalizeCode(reference,language),normalizeCode(current,language));
 return {score,classification:score===100?'EXACT_DUPLICATE':score>=85?'HIGHLY_SIMILAR':score>=55?'MODIFIED_SOLUTION':'NEW_SOLUTION'};
}
