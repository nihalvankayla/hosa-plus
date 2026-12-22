import { DELIVERY_SOLO, rubric } from './parts.js'
export default [
  rubric('talk', 'Persuasive speech', 5, [['Introduction', 15, 'Hooks listeners and states the position'], ['Coverage of the topic', 15, 'Complete, accurate, organized'], ['Conclusion', 15, 'Strong finish'], ['Persuasiveness', 20, 'Could change a judge\'s mind'], ...DELIVERY_SOLO]),
  rubric('paper', 'Paper (judged before)', null, [['Title page', 5, 'All details, with your stance'], ['Opening', 10, 'Attention, thesis, and preview'], ['Coverage of the topic', 10, 'Accurate, high-quality information'], ['Originality', 10, 'Your own thinking'], ['Conclusion', 10, 'Strong finish'], ['Persuasiveness', 20, 'Logic and evidence that convince'], ['Transitions', 5, 'Smooth'], ['Grammar', 5, 'No errors'], ['Spelling and punctuation', 5, 'No errors'], ['Format', 5, 'Arial 12, double-spaced, 1-inch margins'], ['References', 5, 'Included']]),
]
