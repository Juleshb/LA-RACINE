/** Official nursery bulletin comments. The teacher picks one per child. */
export const NURSERY_BULLETIN_COMMENTS = [
  'Excellent travail. Félicitations pour ton sérieux et ta bonne conduite. Continue comme ça.',
  'Très bon travail. En gardant ton calme en classe, tu pourras encore mieux exprimer tes capacités.',
  "Tu fais des efforts, nous t'encourageons. Avec un suivi régulier en classe, tu vas progresser.",
  'Tu as des capacités. Avec un peu plus de calme, de concentration et de suivi en classe, tu pourras mieux réussir. Nous restons à tes côtés.',
  'Très bon travail quand tu es avec nous. Une présence plus régulière te permettra de bien garder ton rythme et de continuer à progresser.',
  "Nous t'encourageons. Avec une présence plus régulière et un suivi en classe, tu pourras progresser petit à petit.",
  'Bravo pour tes beaux progrès ! Le suivi a bien aidé. Continue avec le même courage.',
  'Très bon travail. En restant un peu plus attentif en classe, tu pourras encore mieux réussir.',
  "Nous t'encourageons à continuer tes efforts. Avec plus d'attention en classe et un suivi régulier, tu pourras progresser.",
  'Très bon travail, félicitations ! Nous t\'encourageons à avoir confiance en toi et à participer un peu plus, tu as de belles capacités.',
  'Tu as des capacités. Nous t\'encourageons à prendre confiance en toi et à participer davantage. Avec un suivi doux en classe, tu vas progresser.',
];

export function nurseryCommentText(index) {
  const n = Number(index);
  if (!Number.isInteger(n) || n < 1 || n > NURSERY_BULLETIN_COMMENTS.length) return null;
  return NURSERY_BULLETIN_COMMENTS[n - 1];
}
