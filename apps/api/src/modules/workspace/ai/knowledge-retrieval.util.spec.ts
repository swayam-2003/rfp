import {
  collapseLibraryRowsByAnswer,
  pickKnowledgeCitations,
} from './knowledge-retrieval.util';

const sharedAnswer =
  'Complied. Tickets are created from email (AI mail-to-ticket engine), the self-service web portal.';

describe('knowledge-retrieval.util', () => {
  it('collapses duplicate library answers before scoring', () => {
    const library = [
      { id: 'a', q: 'Incident channels', a: sharedAnswer, section: 'Incident Management' },
      { id: 'b', q: 'Channels', a: sharedAnswer, section: '1' },
      { id: 'c', q: 'Other', a: sharedAnswer, section: '1' },
    ];
    expect(collapseLibraryRowsByAnswer(library)).toHaveLength(1);
    const tokens = new Set(['ticket', 'email', 'portal']);
    const hits = pickKnowledgeCitations(library, [], tokens, 6);
    expect(hits).toHaveLength(1);
    expect(hits[0]?.label).toBe('Incident Management');
  });
});
