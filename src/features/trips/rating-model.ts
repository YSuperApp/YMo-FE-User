export type TripRating={stars:number;comment:string|null;createdAt:string};
export type RatingInput={stars:number;comment:string|null};
export const MAX_RATING_COMMENT=500;
export const RATING_LABELS=['Rất không hài lòng','Không hài lòng','Bình thường','Hài lòng','Rất hài lòng'] as const;
export function decodeRating(value:unknown):TripRating {
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('INVALID_RATING');
  const r=value as Record<string,unknown>;
  if(!Number.isInteger(r.stars)||Number(r.stars)<1||Number(r.stars)>5||
    (r.comment!==null&&(typeof r.comment!=='string'||r.comment.length>MAX_RATING_COMMENT))||
    typeof r.createdAt!=='string'||!Number.isFinite(Date.parse(r.createdAt)))throw Error('INVALID_RATING');
  return {stars:r.stars as number,comment:r.comment as string|null,createdAt:r.createdAt};
}
export function ratingInput(stars:number,comment:string):RatingInput|null {
  if(!Number.isInteger(stars)||stars<1||stars>5||comment.length>MAX_RATING_COMMENT||
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/.test(comment))return null;
  return {stars,comment:comment.trim()||null};
}
