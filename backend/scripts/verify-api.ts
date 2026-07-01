// Verifies relational integrity, validation rules, and cascading deletes.
import { prisma } from '../src/lib/prisma';

async function testCascadeDeletesAndConstraints() {
  await prisma.card.deleteMany();
  await prisma.boardList.deleteMany();
  await prisma.board.deleteMany();
  await prisma.user.deleteMany();

  const user1 = await prisma.user.create({ data: { name: 'Test User A', email: 'usera@test.com' } });
  const user2 = await prisma.user.create({ data: { name: 'Test User B', email: 'userb@test.com' } });

  const board1 = await prisma.board.create({
    data: {
      name: 'Alpha Board',
      privacy: 'PUBLIC',
      url: '',
      users: { connect: [{ id: user1.id }] }
    }
  });

  const board2 = await prisma.board.create({
    data: {
      name: 'Beta Board',
      privacy: 'PRIVATE',
      url: '',
    }
  });

  const list1 = await prisma.boardList.create({
    data: { name: 'Sprint Backlog', boardId: board1.id, position: 0 }
  });
  const list2 = await prisma.boardList.create({
    data: { name: 'Sprint Backlog Beta', boardId: board2.id, position: 0 }
  });

  const card1 = await prisma.card.create({
    data: { name: 'Setup database', description: 'sqlite db setup', listId: list1.id, position: 0 }
  });
  
  if (card1.assignedUserId !== null) {
    throw new Error('Card default assign is not null');
  }

  const assignResultSuccess = await assignUserToCard(card1.id, user1.id, board1.id);
  if (!assignResultSuccess) throw new Error('Valid assignment blocked');

  const assignResultFailure = await assignUserToCard(card1.id, user2.id, board1.id);
  if (assignResultFailure) throw new Error('Invalid assignment allowed');

  const moveResultCrossBoard = await moveCardToList(card1.id, list2.id, board1.id);
  if (moveResultCrossBoard) throw new Error('Invalid cross-board card move allowed');

  await prisma.board.delete({ where: { id: board1.id } });

  const fetchedList = await prisma.boardList.findUnique({ where: { id: list1.id } });
  const fetchedCard = await prisma.card.findUnique({ where: { id: card1.id } });

  if (fetchedList || fetchedCard) {
    throw new Error('Cascade delete failed');
  }

  console.log('API verification passed.');
}

async function assignUserToCard(cardId: string, userId: string, boardId: string): Promise<boolean> {
  const board = await prisma.board.findUnique({
    where: { id: boardId },
    include: { users: true }
  });
  const isMember = board?.users.some(u => u.id === userId);
  if (!isMember) return false;

  await prisma.card.update({
    where: { id: cardId },
    data: { assignedUserId: userId }
  });
  return true;
}

async function moveCardToList(cardId: string, listId: string, currentBoardId: string): Promise<boolean> {
  const targetList = await prisma.boardList.findUnique({ where: { id: listId } });
  if (!targetList || targetList.boardId !== currentBoardId) return false;

  await prisma.card.update({
    where: { id: cardId },
    data: { listId }
  });
  return true;
}

testCascadeDeletesAndConstraints()
  .catch((e) => {
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
