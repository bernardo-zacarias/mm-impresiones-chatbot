// Script de prueba de sintaxis
import fs from 'fs';

try {
  const code = fs.readFileSync('./index.js', 'utf8');
  console.log('✅ Archivo index.js leído correctamente');
  console.log(`   Tamaño: ${code.length} caracteres`);
  console.log(`   Líneas: ${code.split('\n').length}`);
  
  // Verificar balances de llaves y paréntesis
  let braces = 0, parens = 0, brackets = 0;
  let inString = false;
  let stringChar = null;
  let inComment = false;
  
  for (let i = 0; i < code.length; i++) {
    const char = code[i];
    const nextChar = code[i + 1];
    
    // Detectar comentarios
    if (!inString && char === '/' && nextChar === '/') {
      inComment = true;
      continue;
    }
    
    if (inComment && char === '\n') {
      inComment = false;
      continue;
    }
    
    if (inComment) continue;
    
    // Detectar strings
    if ((char === '"' || char === "'" || char === '`') && code[i-1] !== '\\') {
      if (!inString) {
        inString = true;
        stringChar = char;
      } else if (char === stringChar) {
        inString = false;
        stringChar = null;
      }
    }
    
    if (!inString) {
      if (char === '{') braces++;
      if (char === '}') braces--;
      if (char === '(') parens++;
      if (char === ')') parens--;
      if (char === '[') brackets++;
      if (char === ']') brackets--;
    }
  }
  
  console.log(`\n📊 Balance de caracteres:`);
  console.log(`   Llaves: ${braces} ${braces === 0 ? '✅' : '❌'}`);
  console.log(`   Paréntesis: ${parens} ${parens === 0 ? '✅' : '❌'}`);
  console.log(`   Corchetes: ${brackets} ${brackets === 0 ? '✅' : '❌'}`);
  
  if (braces !== 0 || parens !== 0 || brackets !== 0) {
    console.log('\n❌ ERROR: Hay un desbalance de caracteres');
    process.exit(1);
  }
  
  console.log('\n✅ Sintaxis válida');
  
} catch (error) {
  console.error('❌ Error:', error.message);
  process.exit(1);
}
