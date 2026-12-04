import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

// какие поля собеседника отдаём наружу (без passwordHash)
const peerSelect = {
  id: true,
  email: true,
  fullName: true,
  avatarUrl: true,
} as const;

@Injectable()
export class ConversationsService {
  constructor(private readonly prisma: PrismaService) {}

  // найти или создать диалог между мной и собеседником
  async findOrCreate(myId: string, otherId: string) {
    if (myId === otherId) {
      throw new BadRequestException('Cannot chat with yourself');
    }

    const other = await this.prisma.user.findUnique({
      where: { id: otherId },
      select: peerSelect,
    });
    if (!other) throw new NotFoundException('User not found');

    // сортировка пары: меньший id всегда в userAId
    const [userAId, userBId] = [myId, otherId].sort();

    const conversation = await this.prisma.conversation.upsert({
      where: { userAId_userBId: { userAId, userBId } },
      create: { userAId, userBId },
      update: {},
    });

    return { id: conversation.id, peer: other };
  }

  // список моих диалогов
  async list(myId: string) {
    const conversations = await this.prisma.conversation.findMany({
      where: { OR: [{ userAId: myId }, { userBId: myId }] },
      include: {
        userA: { select: peerSelect },
        userB: { select: peerSelect },
        messages: { orderBy: { id: 'desc' }, take: 1 }, // последнее сообщение
      },
    });

    return conversations
      .map((c) => ({
        id: c.id,
        peer: c.userAId === myId ? c.userB : c.userA,
        lastMessage: c.messages[0] ?? null,
        createdAt: c.createdAt,
      }))
      .sort((a, b) => {
        const ta = (a.lastMessage?.createdAt ?? a.createdAt).getTime();
        const tb = (b.lastMessage?.createdAt ?? b.createdAt).getTime();
        return tb - ta; // свежие сверху
      });
  }
}
