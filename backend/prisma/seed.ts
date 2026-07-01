// Seeds the database with default mock data.
import { prisma } from '../src/lib/prisma';

async function main() {
  await prisma.card.deleteMany();
  await prisma.boardList.deleteMany();
  await prisma.board.deleteMany();
  await prisma.user.deleteMany();

  const alice = await prisma.user.create({
    data: { name: 'Alice Smith', email: 'alice@example.com' },
  });
  const bob = await prisma.user.create({
    data: { name: 'Bob Jones', email: 'bob@example.com' },
  });
  const charlie = await prisma.user.create({
    data: { name: 'Charlie Brown', email: 'charlie@example.com' },
  });
  const dave = await prisma.user.create({
    data: { name: 'Dave Miller', email: 'dave@example.com' },
  });

  const board1 = await prisma.board.create({
    data: {
      name: 'Acme Website Launch',
      privacy: 'PUBLIC',
      url: '',
      users: {
        connect: [{ id: alice.id }, { id: bob.id }, { id: charlie.id }],
      },
    },
  });

  const board2 = await prisma.board.create({
    data: {
      name: 'Secret Marketing Campaign',
      privacy: 'PRIVATE',
      url: '',
      users: {
        connect: [{ id: alice.id }, { id: dave.id }],
      },
    },
  });

  await prisma.board.update({
    where: { id: board1.id },
    data: { url: `/boards/${board1.id}` },
  });
  await prisma.board.update({
    where: { id: board2.id },
    data: { url: `/boards/${board2.id}` },
  });

  const listTodo = await prisma.boardList.create({
    data: {
      name: 'To Do',
      boardId: board1.id,
      position: 0,
    },
  });

  const listProgress = await prisma.boardList.create({
    data: {
      name: 'In Progress',
      boardId: board1.id,
      position: 1,
    },
  });

  const listDone = await prisma.boardList.create({
    data: {
      name: 'Done',
      boardId: board1.id,
      position: 2,
    },
  });

  const listIdeation = await prisma.boardList.create({
    data: {
      name: 'Ideation',
      boardId: board2.id,
      position: 0,
    },
  });

  await prisma.card.create({
    data: {
      name: 'Setup Next.js & Prisma Boilerplate',
      description: 'Initialize the framework, database schema, SQLite adapter, and folder structures.',
      listId: listDone.id,
      assignedUserId: alice.id,
      position: 0,
    },
  });

  await prisma.card.create({
    data: {
      name: 'Design Beautiful Glassmorphic Landing Page',
      description: 'Create the primary design layout with high aesthetics, fluid animations, and dark/light support.',
      listId: listProgress.id,
      assignedUserId: bob.id,
      position: 0,
    },
  });

  await prisma.card.create({
    data: {
      name: 'Implement RESTful Route Handlers',
      description: 'Build robust Next.js API endpoints for boards, users, lists, and cards with validation.',
      listId: listTodo.id,
      assignedUserId: charlie.id,
      position: 0,
    },
  });

  await prisma.card.create({
    data: {
      name: 'Write Unit & E2E Verification Tests',
      description: 'Set up test suites and curl scripts to verify cascade deletes and move-card endpoints.',
      listId: listTodo.id,
      assignedUserId: null,
      position: 1,
    },
  });

  await prisma.card.create({
    data: {
      name: 'Brainstorm Campaign Slogans',
      description: 'Draft initial copy ideas for the secret launch event.',
      listId: listIdeation.id,
      assignedUserId: dave.id,
      position: 0,
    },
  });
}

main()
  .catch((e) => {
    throw e;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
