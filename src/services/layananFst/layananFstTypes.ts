export interface SosmedAuthor {
  name: string;
  username: string;
  prodi: string;
  avatar: string;
  profileUrl: string;
}

export interface SosmedMedia {
  type: 'image' | 'file';
  url: string;
  name?: string;
}

export interface SosmedPost {
  id: number;
  code: string;
  author: SosmedAuthor;
  createdAt: string;
  content: string;
  visibility: string;
  verifiedBadge?: string;
  likesCount: number;
  isLiked: boolean;
  commentsCount: number;
  shareUrl: string;
  canDelete: boolean;
  deleteUrl?: string;
  media: SosmedMedia[];
}

export interface SosmedComment {
  id: number;
  author: {
    name: string;
    avatar: string;
    prodi?: string;
  };
  createdAt: string;
  content: string;
  canDelete: boolean;
  deleteUrl?: string;
}

export interface SosmedUserProfile {
  name: string;
  username: string;
  prodi: string;
  avatar: string;
  postsCount: number;
  followersCount: number;
  followingCount: number;
  profileUrl: string;
}

export interface SosmedSearchUser {
  id: number;
  name: string;
  handle?: string;
  prodi: string;
  avatar: string;
  profile_url: string;
  is_following: boolean;
}

export interface SosmedFeedResult {
  posts: SosmedPost[];
  currentUser?: SosmedUserProfile;
  recommendedUsers: SosmedSearchUser[];
  csrfToken: string;
  nextPageUrl?: string | null;
}

export interface SosmedPostDetailResult {
  post: SosmedPost;
  comments: SosmedComment[];
  csrfToken: string;
}

export interface SosmedUserProfileDetail {
  id?: number;
  name: string;
  username: string;
  handle?: string;
  avatar: string;
  prodi: string;
  role?: string;
  postsCount: number;
  followersCount: number;
  followingCount: number;
  isFollowing?: boolean;
  posts: SosmedPost[];
  csrfToken: string;
}
