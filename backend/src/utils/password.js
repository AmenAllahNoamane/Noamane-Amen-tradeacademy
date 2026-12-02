// Génération de mots de passe temporaires (création de compte, réinitialisation par l'admin).
// node:crypto fournit un hasard cryptographique, contrairement à Math.random() (prévisible).
import { randomInt } from 'node:crypto';

// Caractères ambigus retirés (0/O, 1/l/I) : le mot de passe est recopié à la main par l'apprenant.
const UPPERCASE = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const LOWERCASE = 'abcdefghijkmnopqrstuvwxyz';
const DIGITS = '23456789';
const ALL = UPPERCASE + LOWERCASE + DIGITS;

const LENGTH = 12;

// Un caractère tiré au hasard dans une chaîne.
function randomChar(characters) {
  return characters[randomInt(characters.length)];
}

// 12 caractères avec au moins une majuscule, une minuscule et un chiffre :
// il respecte donc la règle de robustesse de changePasswordSchema.
export function generateTemporaryPassword() {
  // 1. On garantit un caractère de chaque catégorie...
  const chars = [randomChar(UPPERCASE), randomChar(LOWERCASE), randomChar(DIGITS)];

  // 2. ...puis on complète avec des caractères quelconques.
  while (chars.length < LENGTH) {
    chars.push(randomChar(ALL));
  }

  // 3. Mélange de Fisher-Yates : sinon les 3 premiers caractères seraient toujours
  //    une majuscule, une minuscule et un chiffre (motif prévisible).
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1); // 0 ≤ j ≤ i
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  return chars.join('');
}
