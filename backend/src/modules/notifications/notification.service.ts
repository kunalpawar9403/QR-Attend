import { env } from '../../config/env';
import { prisma } from '../../config/prisma';
import { logger } from '../../utils/logger';

export type NotificationType =
  | 'ATTENDANCE_SUCCESS'
  | 'LATE_ARRIVAL'
  | 'ABSENCE'
  | 'MISSING_CHECKOUT'
  | 'LEAVE_APPROVED'
  | 'LEAVE_REJECTED'
  | 'PARENT_ATTENDANCE_ALERT';

export type DeliveryChannel = 'IN_APP' | 'EMAIL' | 'FCM';

export interface NotificationPayload {
  organizationId: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  channels?: DeliveryChannel[];
  metadata?: Record<string, unknown>;
}

interface NotificationProvider {
  send(payload: NotificationPayload, recipientEmail?: string): Promise<void>;
}

const inAppProvider: NotificationProvider = {
  async send(payload) {
    await prisma.notification.create({
      data: {
        organizationId: payload.organizationId,
        userId: payload.userId,
        channel: 'IN_APP',
        title: payload.title,
        body: payload.body,
        metadata: {
          type: payload.type,
          ...(payload.metadata ?? {}),
        },
      },
    });
  },
};

const emailProvider: NotificationProvider = {
  async send(payload, recipientEmail) {
    if (!env.SMTP_HOST || !recipientEmail) {
      logger.debug('Email provider skipped (SMTP not configured or missing email)', {
        type: payload.type,
        userId: payload.userId,
      });
      return;
    }

    await prisma.notification.create({
      data: {
        organizationId: payload.organizationId,
        userId: payload.userId,
        channel: 'EMAIL',
        title: payload.title,
        body: payload.body,
        metadata: {
          type: payload.type,
          to: recipientEmail,
          smtpHost: env.SMTP_HOST,
          ...(payload.metadata ?? {}),
        },
      },
    });
  },
};

const fcmProvider: NotificationProvider = {
  async send(payload) {
    if (!env.FCM_SERVER_KEY) {
      logger.debug('FCM provider skipped (FCM_SERVER_KEY not configured)', {
        type: payload.type,
        userId: payload.userId,
      });
      return;
    }

    logger.info('FCM push notification queued', {
      userId: payload.userId,
      organizationId: payload.organizationId,
      type: payload.type,
      title: payload.title,
    });
  },
};

/**
 * Dispatches notifications across configured channels without ever throwing
 * back into attendance or leave transactions.
 */
export async function dispatchNotificationSafe(
  payload: NotificationPayload
): Promise<void> {
  try {
    const channels = payload.channels ?? ['IN_APP', 'EMAIL', 'FCM'];
    let recipientEmail: string | undefined;

    if (channels.includes('EMAIL')) {
      const user = await prisma.user.findFirst({
        where: { id: payload.userId, deletedAt: null },
        select: { email: true },
      });
      recipientEmail = user?.email;
    }

    const tasks: Promise<void>[] = [];
    if (channels.includes('IN_APP')) tasks.push(inAppProvider.send(payload));
    if (channels.includes('EMAIL')) tasks.push(emailProvider.send(payload, recipientEmail));
    if (channels.includes('FCM')) tasks.push(fcmProvider.send(payload));

    await Promise.allSettled(tasks);
  } catch (err) {
    logger.error('Non-fatal notification dispatch failure', {
      type: payload.type,
      userId: payload.userId,
      error: err instanceof Error ? err.message : 'Unknown error',
    });
  }
}

export async function notifyStudentParentsSafe(params: {
  organizationId: string;
  studentUserId: string;
  status: string;
  attendanceDate: string;
}): Promise<void> {
  try {
    const student = await prisma.student.findFirst({
      where: {
        organizationId: params.organizationId,
        userId: params.studentUserId,
        deletedAt: null,
      },
      include: {
        user: { select: { firstName: true, lastName: true } },
        studentParents: {
          include: {
            parent: { select: { userId: true } },
          },
        },
      },
    });

    if (!student || student.studentParents.length === 0) return;

    const studentName = `${student.user.firstName} ${student.user.lastName}`;
    await Promise.allSettled(
      student.studentParents.map((sp) =>
        dispatchNotificationSafe({
          organizationId: params.organizationId,
          userId: sp.parent.userId,
          type: 'PARENT_ATTENDANCE_ALERT',
          title: `Student Attendance Alert: ${studentName}`,
          body: `${studentName} was marked ${params.status} on ${params.attendanceDate}.`,
          metadata: {
            studentId: student.id,
            status: params.status,
            attendanceDate: params.attendanceDate,
          },
        })
      )
    );
  } catch (err) {
    logger.error('Non-fatal parent notification failure', {
      studentUserId: params.studentUserId,
      error: err instanceof Error ? err.message : 'Unknown error',
    });
  }
}
