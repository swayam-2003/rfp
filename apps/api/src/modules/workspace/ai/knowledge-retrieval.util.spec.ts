import {
  hasAdequateKnowledgeSupport,
  pickKnowledgeCitations,
  tokeniseRequirementQuery,
} from './knowledge-retrieval.util';

describe('knowledge-retrieval.util', () => {
  it('requires a minimum match score before drafting', () => {
    const tokens = tokeniseRequirementQuery('ITSM', 'ticket from email');
    const weak = pickKnowledgeCitations(
      [{ id: 'l1', q: 'Unrelated', a: 'Other topic', section: '' }],
      [],
      tokens,
    );
    expect(hasAdequateKnowledgeSupport(weak)).toBe(false);

    const strong = pickKnowledgeCitations(
      [
        {
          id: 'l2',
          q: 'Ticket channels',
          a: 'Tickets from email, web forms, chat and phone are supported.',
          section: 'ITSM',
        },
      ],
      [],
      tokens,
    );
    expect(hasAdequateKnowledgeSupport(strong)).toBe(true);
  });
});