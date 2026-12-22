// What each presentation event turns in, from HOSA's 2026-27 guidelines. Check every fall.
//
// format: 'pages'  typed pages with a running header   (limit counts the title page to be safe)
//         'slides' an outline made of slides           (a line with --- starts a new slide)
//         'poster' a 48 x 36 inch research poster      (max counts words)
//         'notes'  no document is judged, so this is a planning space
// Section: [key, title, hint, { max, kind }]. kind: 'title' fill-in form · 'refs' sources · 'log' offers the activity list ·
// 'outside' pages added later, such as signed forms.
// confirm: rules the app can't check by itself.

const TITLE = ['Event name', 'Team member names', 'HOSA division', 'HOSA chapter number', 'School name', 'Chartered association (state)']
const title = (...more) => ['title', 'Title page', 'Judges check that every item is here.', { kind: 'title', fields: [...TITLE, ...more, 'Last names for the page header'], max: 1 }]
const refs = (hint = 'List every source, one per line. Clean and easy to read earns the points.') => ['references', 'References', hint, { kind: 'refs' }]
const PDF = 'Everything is in ONE combined PDF. Judges will not open anything else.'
const STATE = 'We asked our advisor for our state deadline and upload steps.'
const LINKS = 'Every link opens in a private browser window without signing in.'
const OWN = 'Every sentence is our own work, and copied words have credit.'
const DRESS = 'Everyone has a photo ID and business attire or the HOSA uniform.'
const CARDS = 'We practiced with notecards only.'

export const PORTFOLIOS = {
  'community-awareness': {
    format: 'pages', limit: 12,
    sections: [
      title('Title of campaign', 'Target audience'),
      ['activities', 'Activities conducted', 'What you did and when. Original campaigns are encouraged.', { kind: 'log' }],
      ['publicity', 'Publicity and marketing', 'Articles, flyers, announcements, posts. Explain each photo or link in a line.'],
      ['verification', 'Proof of presenting', 'Dated programs or photos of your team presenting, each with a short note.'],
      ['impact', 'People impacted', 'How many people you reached and how you know. Estimates are fine when they are realistic.'],
      refs(),
    ],
    confirm: [PDF, LINKS, 'Photos are dated and have a short explanation.', 'We will not show the portfolio during the presentation.', CARDS, OWN, STATE, DRESS],
  },
  'mrc-partnership': {
    format: 'pages', limit: 16,
    sections: [
      title(),
      ['form', 'Partnership forms', 'Signed pages you will add to the PDF. We count them toward the limit.', { kind: 'outside', pages: 2 }],
      ['partnership', 'Our partnership', 'The level, quality, and amount of work with your MRC unit, including hours and people.'],
      ['summary', 'Summary of activities', 'For each activity: name, description, impact category, and how you worked with the MRC.', { kind: 'log' }],
      ['proof', 'Publicity and photos', 'Dated photos, programs, and articles.'],
      refs('List any sources you used.'),
    ],
    confirm: ['The MRC leader and our chapter representative signed the Partnership Verification Form.', 'The MRC leader signed at the start and again after reviewing the finished portfolio.', "The MRC leader's full mailing address is included.", PDF, CARDS, OWN, STATE, DRESS],
  },
  'researched-persuasive-writing': {
    format: 'pages', limit: 3,
    sections: [
      ['title', 'Title page', 'Judges check that every item is here.', { kind: 'title', max: 1, fields: ['Event name', 'Your name', 'HOSA division', 'HOSA chapter number', 'School name', 'Chartered association (state)', 'Title of paper, with your stance', 'Last name for the page header'] }],
      ['body', 'Your paper', 'Exactly two double-spaced pages. State your stance early and defend it.', { max: 2, plain: true }],
      refs(),
    ],
    confirm: [PDF, 'My stance is clear in the title and the first paragraph.', 'I can defend the other side too.', CARDS, OWN, STATE, DRESS],
  },
  'health-career-display': {
    format: 'slides', limit: 16,
    sections: [
      title(),
      ['overview', 'Career overview', 'What this career is.', { max: 2 }],
      ['jobs', 'Job responsibilities', 'What a normal day looks like.', { max: 2 }],
      ['education', 'Education needed', 'Degrees, licenses, and years.', { max: 2 }],
      ['salary', 'Entry level salary', 'Local, national, or global. Name the source and year.', { max: 2 }],
      ['benefits', 'Benefits and challenges', 'Both sides, honestly.', { max: 2 }],
      ['more', 'More career information', 'Anything else judges should know.', { max: 2 }],
      ['creative', 'Creative and artistic impact', 'What your display looks like and what makes it stand out.', { max: 2 }],
      ['photo', 'Photo of the finished display', 'One slide with one photo of the whole board.', { max: 1 }],
      refs(),
    ],
    confirm: ['The photo shows our finished display board.', 'Artwork is ours or used with permission.', PDF, OWN, STATE, DRESS],
  },
  'medical-innovation': {
    format: 'slides', limit: 13,
    sections: [
      title(),
      ['innovation', 'The innovation', 'What it is, what it does, and how it is used.', { max: 4 }],
      ['future', 'Impact on the future of healthcare', 'What changes if this is widely used.', { max: 2 }],
      ['quality', 'Quality of life', 'How it could make life better for patients.', { max: 2 }],
      ['cost', 'Lower costs', 'How it could reduce healthcare costs. Show the math.', { max: 2 }],
      ['creative', 'Creative and artistic impact', 'How your exhibit will look and why it stands out.', { max: 2 }],
      refs(),
    ],
    confirm: ['The outline matches the exhibit we will bring.', 'Artwork is ours or used with permission.', PDF, OWN, STATE, DRESS],
  },
  'research-poster': {
    format: 'poster',
    sections: [
      ['heading', 'Title and team', 'A title that grabs attention, then names, division, chapter number, school, and state.', { max: 100 }],
      ['abstract', 'Abstract', 'Purpose, problem, design, main findings, and what they mean.', { max: 250 }],
      ['methods', 'Methods', 'How you collected and analyzed data, who took part, and possible errors or bias.', { max: 200 }],
      ['results', 'Results', 'What the numbers and comments showed, and why it matters.', { max: 200 }],
      ['conclusions', 'Conclusions', 'What it means for your community and the world.', { max: 200 }],
      ['references', 'References', 'One source per line.', { max: 100 }],
      ['thanks', 'Acknowledgements', 'Thank everyone who helped.', { max: 60 }],
    ],
    confirm: ['The poster is 48 x 36 inches, landscape, saved as a PDF.', 'It has 2 to 5 images, such as charts and photos.', 'Everyone in our study agreed to take part.', 'All research happened between July 1, 2026 and May 15, 2027.', 'We collected this data ourselves.', OWN, STATE, DRESS],
  },
  'mental-health-promotion': {
    format: 'notes',
    sections: [
      ['topic', 'Topic and factors', 'The risk or protective factors you chose, and why your school needs this.'],
      ['consultant', 'Consultant notes', 'Who you met, when, and what they advised.'],
      ['campaign', 'Posts and links', 'Each post, its platform, and its public link.', { kind: 'log' }],
      ['impact', 'Impact', 'Views, comments, and what changed.'],
      refs(),
    ],
    confirm: [`${LINKS} One private link can make the whole project score zero.`, 'We used chapter or campaign accounts, not personal ones.', 'The Mental Health Consultant form is complete and in the PDF.', 'Judges can see everything in 7 minutes.', PDF, OWN, STATE, DRESS],
  },
  'public-service-announcement': {
    format: 'notes',
    sections: [
      ['concept', 'Concept and audience', 'The one message, who needs it, and the style.'],
      ['shots', 'Shot list', 'Each shot with its seconds. The total must be 30 or less, counting title and credits.'],
      ['airing', 'Where it aired', 'Dates, places, and how many people saw it.', { kind: 'log' }],
      ['impact', 'Impact', 'Numbers and comments from viewers.'],
      refs(),
    ],
    confirm: ['The video is 30 seconds or less from the first picture or sound to the last.', 'The Air Date form is signed by a school or community leader.', 'The Copyright form is complete.', 'Every member has a Brain Health certificate in the PDF.', 'Our team did all of the filming and editing.', LINKS, PDF, OWN, STATE, DRESS],
  },
  'public-health': {
    format: 'notes',
    sections: [
      ['trailer', 'Trailer plan (3 minutes)', 'The moments that will make judges want to see more.'],
      ['show', 'Full presentation plan (10 minutes)', 'Scenes, props, costumes, and who does what.'],
      ['community', 'Community presentation', 'Who you presented to, when, and how they reacted.', { kind: 'log' }],
      refs(),
    ],
    confirm: ['The trailer is 3 minutes or less.', LINKS, 'We gave the full presentation to a live community audience.', 'The full presentation is 10 minutes or less.', 'Our devices run on battery power.', 'We finished the pre-survey.', OWN, STATE, DRESS],
  },
  'family-medicine-physician': {
    format: 'notes',
    sections: [
      ['physician', 'Interview 1: family physician', 'Date, name, and answers. Dig into WHY they chose family medicine.'],
      ['second', 'Interview 2', 'A medical student interested in family medicine, or another family physician.'],
      ['fit', 'Is it right for me?', 'What you learned about yourself. Saying no is fine if you explain it.'],
      ['peers', 'Peer presentation', 'When, where, and who came. You tell the judges this at the start.', { kind: 'log' }],
      refs(),
    ],
    confirm: ['One interview was with a family medicine physician.', 'The Interview Verification Form is uploaded. Missing it costs 15 points.', 'I presented live to my peers.', 'The presentation is 10 minutes or less.', 'I start by saying who I interviewed, when, and where I presented.', OWN, STATE, DRESS],
  },
  'prepared-speaking': {
    format: 'notes',
    sections: [['stories', 'Stories and examples', 'Real moments you could use. One strong story beats five facts.'], refs('Any facts you quote, one per line.')],
    confirm: ['The speech is 5 minutes or less.', 'I can be heard at the back of a room without a microphone.', 'I use notecards only, with no props.', OWN, STATE, DRESS],
  },
  'health-policy-writing': {
    format: 'notes',
    sections: [['facts', 'Facts I know by heart', 'You can\'t look anything up during the event, so collect strong facts and memorize them.'], ['stories', 'Personal stories', 'Times a health policy affected you, your family, or your town.']],
    confirm: ['I know the letter parts by heart: address, greeting, subject, my contact details, position, three points, why it matters, conclusion asking for a reply.', 'My laptop holds a charge for over an hour. No outlets are allowed.', 'I can finish a letter in 60 minutes.', 'My device is not blocked by a school firewall.', STATE, DRESS],
  },
}
