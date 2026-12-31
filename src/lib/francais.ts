/** « d'Alice », « de Sam », « d'Yves », « de Yann », « d'Hélène » : l'élision devant un nom propre. */
export const de = (nom: string) =>
  (/^([aeiouàâäéèêëîïôöûüœæ]|y[^aeiouéèê]|h([éèê]|e|u|ip|ono))/i.test(nom.trim()) ? `d'${nom}` : `de ${nom}`);
