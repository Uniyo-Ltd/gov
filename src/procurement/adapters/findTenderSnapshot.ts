import type { NoticeRepository } from '../application/explore';
import notices from './selected-notices.json';

export const findTenderSnapshot: NoticeRepository = { list: () => notices };
