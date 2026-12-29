export const FIND_ME_WIDTH: number;
export const FIND_ME_HEIGHT: number;

export interface FindMeImageInput {
  username: string;
  tattoo: string;
  photo: string;
  /** 0 to 1: which part of the picture is kept when it is cropped. */
  tattooPosition?: number;
  photoPosition?: number;
}

export function handleText(username: string): string;
export function coverCrop(
  imgW: number,
  imgH: number,
  boxW: number,
  boxH: number,
  position?: number
): { sx: number; sy: number; sw: number; sh: number };
export function renderFindMeImage(input: FindMeImageInput): Promise<Blob>;
