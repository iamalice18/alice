export interface Performance {
  idx: string;
  title: string;
  genre: string;
  period: string;
  poster: string;
  status: string; // 예매중 / 마감 등
}

export interface PerformanceDetail extends Performance {
  info: { label: string; value: string }[];
  bodyHtml: string;
  files: Attachment[];
}

export interface BoardItem {
  title: string;
  category: string;
  date: string;
  author: string;
  views: string;
  pinned: boolean;
  hasFile: boolean;
  /** 상세 보기용 bbs_data 값 */
  key: string;
}

export interface Attachment {
  name: string;
  url: string;
}

export interface BoardPost {
  title: string;
  category: string;
  author: string;
  date: string;
  views: string;
  /** 모집기간 등 제목 아래 추가 정보 */
  notes: string[];
  files: Attachment[];
  bodyHtml: string;
}

export interface GalleryItem {
  title: string;
  date: string;
  thumb?: string;
  image?: string;
  youtube?: string;
  key: string;
}

export interface Paged<T> {
  items: T[];
  hasMore: boolean;
}
