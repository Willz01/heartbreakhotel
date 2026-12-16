import type {Story} from './community-model.ts';

export const seed: Story[] = [{
    id: 'demo-1',
    title: 'He said he needed space. Apparently, her name was Space.',
    body: 'Three years together. A shared Netflix account. A plant named Kevin. And all I got was “I need to find myself.” Found him in her Instagram story instead. Anyway, I kept Kevin. 🌱',
    author: 'emotionally.unavailable',
    uid: 'starter-emotional',
    tag: 'The audacity',
    score: 0,
    votes: {},
    comments: [{
        id: 'r1',
        body: 'Kevin deserves a stable home. You made the right call.',
        author: 'certified.overthinker',
        uid: 'starter-overthinker'
    }],
    demo: true
}, {
    id: 'demo-2',
    title: 'I finally deleted the screenshots.',
    body: 'Not the photos. Not yet. But the screenshots of the conversations I kept rereading to see where it went wrong. Tiny win. Huge feelings.',
    author: 'peachy.again',
    uid: 'starter-peachy',
    tag: 'Healing era',
    score: 0,
    votes: {},
    comments: [{id: 'r2', body: 'Tiny wins count. Proud of you, stranger.', author: 'soft.heart', uid: 'starter-soft'}],
    demo: true
}, {
    id: 'demo-3',
    title: 'Is liking your ex’s story a federal crime?',
    body: 'Asking for a friend. The friend is me. It was from 2022. I would like to enter witness protection immediately.',
    author: 'delulu.deluxe',
    uid: 'starter-delulu',
    tag: 'It’s complicated',
    score: 0,
    votes: {},
    comments: [],
    demo: true
}, {
    id: 'demo-4',
    title: 'Plot twist: the love of my life is my life.',
    body: 'Took myself to dinner. Ordered dessert. Didn’t have to explain why I was quiet. Starting to think being alone and being lonely are very different things.',
    author: 'main.character',
    uid: 'starter-main',
    tag: 'Self-love club',
    score: 0,
    votes: {},
    comments: [],
    demo: true
}];
