// The same rules supply the conversation and the save transaction. The
// reducer rechecks the preconditions so a repeated tap cannot pay twice.
export const counters = {
  pottingShed: { label:'Nia’s herb rack', verb:'Pack glowmint', detail:'Shelter from wild encounters' },
  workshop: { label:'Beck’s lamp desk', verb:'Fit a lens', detail:'Reveal hidden survey stones' },
  caravan: { label:'Finch’s parcels', verb:'Carry mail', detail:'A daily delivery to Alder Reach' },
  leagueHall: { label:'Survey desk', verb:'Check survey', detail:'Register three cave discoveries' },
  mill: { label:'Kit’s music box', verb:'Learn the echo', detail:'Call a hidden cave companion' },
  cottage: { label:'Rowan’s tea table', verb:'Fill flask', detail:'Spring Water for your companion' },
};
export const stoneNames = {lantern:'Sunstone', mirror:'River pearl', windrise:'Sky quartz'};
export const surveyCount = book => Object.keys(stoneNames).filter(k => book.stones?.[k]).length;
export function passageVisit(book, id, today) {
  const say = (text, changes, item) => ({text, changes, item});
  switch (id) {
    case 'pottingShed':
      return book.mint ? say('Your glowmint pouch is full. It keeps the blue moss quiet for one cave crossing. Visit again to refill it.')
        : say('Nia wraps glowmint in a leaf. Wild companions will give you space until you return to South Tunnel. The echo bell still works.', {mint:true});
    case 'workshop':
      return book.lens ? say('Beck polishes your lens. Look for a golden halo around a survey stone in each cavern.')
        : say('Beck clips an amber lens to your lamp. The three survey stones will glow gold, even from the other side of the room.', {lens:true});
    case 'caravan':
      if (book.delivered === today) return say('Your delivery made it across the mountain. Finch will have another letter tomorrow.');
      return book.letter ? say('The letter goes in Alder Reach’s red postbox on the upper harbor street, between Harbor Gym and Bluebell Inn.')
        : say('Finch hands you a letter for the first settlers. Drop it in the red postbox at Alder Reach for a Kinship Knot.', {letter:true});
    case 'leagueHall': {
      const missing = Object.keys(stoneNames).filter(key => !book.stones?.[key]);
      if (missing.length) return say('Glimmerdeep survey · ' + surveyCount(book) + '/3. Find ' + missing.map(k => stoneNames[k]).join(', ') + '. Beck has a lens to help you spot them.');
      return book.badge ? say('Your name is on the gallery wall. Glimmerdeep Surveyor · 3/3. ' + (book.crossed ? 'Alder Reach charted.' : 'Follow the stairs to the light.'))
        : say('The League stamps your journal with the Glimmerdeep Surveyor seal. A Bond Charm is tucked inside.', {badge:true}, 'charm');
    }
    case 'mill':
      return book.song ? say('Two short notes and a long one. Play them at the little bell in Windrise Steps to meet the cave’s singer.')
        : say('A note from Kit reads “Two short notes, one long.” You learn the echo call for the bell in Windrise Steps.', {song:true});
    case 'cottage':
      return book.flask === today ? say('The pitcher is empty. Rowan fills it each morning. Use Spring Water in the bag to restore 35 Resolve.')
        : say('You pack Spring Water for your companion. Rowan’s map shows two bridges across Mirror Lake. Both reach the stairs.', {flask:today}, 'water');
    case 'postbox':
      if (book.delivered === today) return say('The red flag is up. Today’s letter is safe inside.');
      return !book.letter ? say('For mail from Sunkist Lane. Finch has letters at the wagon on East Lane.')
        : say('You post the letter. A little drawer springs open with your courier fee, one Kinship Knot.', {letter:false,delivered:today}, 'knot');
    case 'cache':
      return book.cache ? say('The supply chest is empty.') : say('Under the old survey notes you find a Kinship Knot. You slip it into your bag.', {cache:true}, 'knot');
    case 'cross': return say('Alder Reach', book.crossed ? null : {crossed:true});
    case 'leave': return say('Back at the tunnel', book.mint ? {mint:false} : null);
    default: {
      if (!Object.hasOwn(stoneNames, id)) return null;
      if (book.stones?.[id]) return say(stoneNames[id] + ' · The rubbing is already in your survey book.');
      const stones = {...book.stones, [id]:true};
      const count = surveyCount({stones});
      return say('You take a rubbing of the ' + stoneNames[id] + '. Survey ' + count + '/3. ' +
        (count === 3 ? 'Take all three rubbings to League Hall.' : 'One stone lies in each cavern.'), {stones});
    }
  }
}
