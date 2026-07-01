import express from 'express';
import cors from 'cors';
import { prisma } from './lib/prisma';

const app = express();
const port = process.env.PORT || 5001;

app.use(cors());
app.use(express.json());

// 1. Users APIs
app.get('/api/users', async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
    });
    res.json(users);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/users', async (req, res) => {
  try {
    const { name, email } = req.body;
    if (!name || !email) {
      return res.status(400).json({ error: 'Name and email are required' });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(400).json({ error: 'Email already exists' });
    }

    const user = await prisma.user.create({
      data: { name, email },
    });
    res.status(201).json(user);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 2. Boards APIs
app.get('/api/boards', async (req, res) => {
  try {
    const boards = await prisma.board.findMany({
      include: {
        users: {
          select: { id: true, name: true, email: true }
        },
        _count: {
          select: { lists: true }
        }
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(boards);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/boards', async (req, res) => {
  try {
    const { name, privacy } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Board name is required' });
    }

    const boardPrivacy = privacy === 'PRIVATE' ? 'PRIVATE' : 'PUBLIC';
    const board = await prisma.board.create({
      data: {
        name,
        privacy: boardPrivacy,
        url: '', // temp
      },
    });

    const updatedBoard = await prisma.board.update({
      where: { id: board.id },
      data: {
        url: `/boards/${board.id}`,
      },
    });
    res.status(201).json(updatedBoard);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/boards/:boardId', async (req, res) => {
  try {
    const { boardId } = req.params;
    const board = await prisma.board.findUnique({
      where: { id: boardId },
      include: {
        users: {
          select: { id: true, name: true, email: true }
        },
        lists: {
          orderBy: { position: 'asc' },
          include: {
            cards: {
              orderBy: { position: 'asc' },
              include: {
                assignedUser: {
                  select: { id: true, name: true, email: true }
                }
              }
            }
          }
        }
      }
    });

    if (!board) {
      return res.status(404).json({ error: 'Board not found' });
    }
    res.json(board);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.patch('/api/boards/:boardId', async (req, res) => {
  try {
    const { boardId } = req.params;
    const { name, privacy } = req.body;

    const board = await prisma.board.findUnique({ where: { id: boardId } });
    if (!board) {
      return res.status(404).json({ error: 'Board not found' });
    }

    const updateData: any = {};
    if (name !== undefined) updateData.name = name;
    if (privacy !== undefined) {
      if (privacy !== 'PUBLIC' && privacy !== 'PRIVATE') {
        return res.status(400).json({ error: 'Privacy must be PUBLIC or PRIVATE' });
      }
      updateData.privacy = privacy;
    }

    const updatedBoard = await prisma.board.update({
      where: { id: boardId },
      data: updateData,
    });
    res.json(updatedBoard);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/boards/:boardId', async (req, res) => {
  try {
    const { boardId } = req.params;
    const board = await prisma.board.findUnique({ where: { id: boardId } });
    if (!board) {
      return res.status(404).json({ error: 'Board not found' });
    }

    await prisma.board.delete({ where: { id: boardId } });
    res.json({ message: 'Board deleted successfully.' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Board Members API
app.post('/api/boards/:boardId/users', async (req, res) => {
  try {
    const { boardId } = req.params;
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    const board = await prisma.board.findUnique({
      where: { id: boardId },
      include: { users: true },
    });
    if (!board) {
      return res.status(404).json({ error: 'Board not found' });
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (board.users.some((u) => u.id === userId)) {
      return res.status(400).json({ error: 'User is already a member of this board' });
    }

    const updatedBoard = await prisma.board.update({
      where: { id: boardId },
      data: {
        users: { connect: { id: userId } },
      },
      include: {
        users: { select: { id: true, name: true, email: true } }
      },
    });
    res.json(updatedBoard);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 3. Lists APIs
app.post('/api/lists', async (req, res) => {
  try {
    const { name, boardId } = req.body;
    if (!name || !boardId) {
      return res.status(400).json({ error: 'Name and boardId are required' });
    }

    const board = await prisma.board.findUnique({ where: { id: boardId } });
    if (!board) {
      return res.status(404).json({ error: 'Board not found' });
    }

    const listsCount = await prisma.boardList.count({ where: { boardId } });
    const newList = await prisma.boardList.create({
      data: {
        name,
        boardId,
        position: listsCount,
      },
    });
    res.status(201).json(newList);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/lists/:listId', async (req, res) => {
  try {
    const { listId } = req.params;
    const list = await prisma.boardList.findUnique({
      where: { id: listId },
      include: {
        cards: {
          orderBy: { position: 'asc' },
          include: {
            assignedUser: { select: { id: true, name: true, email: true } }
          }
        }
      }
    });

    if (!list) {
      return res.status(404).json({ error: 'BoardList not found' });
    }
    res.json(list);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.patch('/api/lists/:listId', async (req, res) => {
  try {
    const { listId } = req.params;
    const { name, position } = req.body;

    const list = await prisma.boardList.findUnique({ where: { id: listId } });
    if (!list) {
      return res.status(404).json({ error: 'BoardList not found' });
    }

    const updateData: any = {};
    if (name !== undefined) updateData.name = name;
    if (position !== undefined) updateData.position = position;

    const updatedList = await prisma.boardList.update({
      where: { id: listId },
      data: updateData,
    });
    res.json(updatedList);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/lists/:listId', async (req, res) => {
  try {
    const { listId } = req.params;
    const list = await prisma.boardList.findUnique({ where: { id: listId } });
    if (!list) {
      return res.status(404).json({ error: 'BoardList not found' });
    }

    await prisma.boardList.delete({ where: { id: listId } });
    res.json({ message: 'BoardList deleted successfully.' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 4. Cards APIs
app.post('/api/cards', async (req, res) => {
  try {
    const { name, description, listId } = req.body;
    if (!name || !listId) {
      return res.status(400).json({ error: 'Card name and listId are required' });
    }

    const list = await prisma.boardList.findUnique({ where: { id: listId } });
    if (!list) {
      return res.status(404).json({ error: 'BoardList not found' });
    }

    const cardsCount = await prisma.card.count({ where: { listId } });
    const card = await prisma.card.create({
      data: {
        name,
        description: description || '',
        listId,
        position: cardsCount,
        assignedUserId: null,
      },
    });
    res.status(201).json(card);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/cards/:cardId', async (req, res) => {
  try {
    const { cardId } = req.params;
    const card = await prisma.card.findUnique({
      where: { id: cardId },
      include: {
        assignedUser: { select: { id: true, name: true, email: true } },
        list: { include: { board: true } }
      }
    });

    if (!card) {
      return res.status(404).json({ error: 'Card not found' });
    }
    res.json(card);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.patch('/api/cards/:cardId', async (req, res) => {
  try {
    const { cardId } = req.params;
    const { name, description, listId, assignedUserId, position } = req.body;

    const card = await prisma.card.findUnique({
      where: { id: cardId },
      include: { list: true }
    });

    if (!card) {
      return res.status(404).json({ error: 'Card not found' });
    }

    const boardId = card.list.boardId;
    const updateData: any = {};

    if (name !== undefined) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (position !== undefined) updateData.position = position;

    if (listId !== undefined) {
      const targetList = await prisma.boardList.findUnique({ where: { id: listId } });
      if (!targetList) {
        return res.status(404).json({ error: 'Target BoardList not found' });
      }
      if (targetList.boardId !== boardId) {
        return res.status(400).json({ error: 'Cards can only be moved across lists in the same board' });
      }
      updateData.listId = listId;
    }

    if (assignedUserId !== undefined) {
      if (assignedUserId === null) {
        updateData.assignedUserId = null;
      } else {
        const user = await prisma.user.findUnique({ where: { id: assignedUserId } });
        if (!user) {
          return res.status(404).json({ error: 'User not found' });
        }

        const board = await prisma.board.findUnique({
          where: { id: boardId },
          include: { users: true }
        });

        const isMember = board?.users.some(u => u.id === assignedUserId);
        if (!isMember) {
          return res.status(400).json({ error: 'User must be a member of the Board to be assigned to this Card' });
        }

        updateData.assignedUserId = assignedUserId;
      }
    }

    const updatedCard = await prisma.card.update({
      where: { id: cardId },
      data: updateData,
      include: {
        assignedUser: { select: { id: true, name: true, email: true } }
      }
    });
    res.json(updatedCard);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/cards/:cardId', async (req, res) => {
  try {
    const { cardId } = req.params;
    const card = await prisma.card.findUnique({ where: { id: cardId } });
    if (!card) {
      return res.status(404).json({ error: 'Card not found' });
    }

    await prisma.card.delete({ where: { id: cardId } });
    res.json({ message: 'Card deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
