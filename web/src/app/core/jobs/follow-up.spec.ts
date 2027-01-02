import { afterFollowUp, dueState, firstFollowUp } from './follow-up';

describe('follow-up rules', () => {
  const today = '2027-01-10';

  it.each([
    ['2027-01-09', 'overdue'],
    ['2027-01-10', 'today'],
    ['2027-01-11', 'upcoming'],
    [null, 'none'],
  ])('treats a next step on %s as %s', (nextActionOn, expected) => {
    expect(dueState({ status: 'applied', nextActionOn }, today)).toBe(expected);
  });

  it('never marks a rejected job as due', () => {
    expect(dueState({ status: 'rejected', nextActionOn: '2027-01-01' }, today)).toBe('none');
  });

  it('plans the first follow-up a week after applying, across a month end', () => {
    expect(firstFollowUp('2027-01-28')).toEqual({
      nextAction: 'Follow up',
      nextActionOn: '2027-02-04',
    });
  });

  it('asks to close the job after the second follow-up', () => {
    expect(afterFollowUp({ followUps: 0 }, today).nextAction).toBe('Follow up again');
    expect(afterFollowUp({ followUps: 1 }, today)).toEqual({
      followUps: 2,
      nextAction: 'Close if no reply',
      nextActionOn: '2027-01-17',
    });
  });
});
