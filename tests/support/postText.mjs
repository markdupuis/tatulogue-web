import assert from 'node:assert/strict';

/** Every post names what TATULOGUE is, within Instagram's limit of 5 hashtags. */
export function assertKeywords(caption) {
  assert.match(caption, /TATULOGUE is ALTERNATIVE SOCIAL MEDIA for tattooers and tattoo culture\. Free\. 18\+\./);
  assert.deepEqual(caption.match(/#\w+/g), [
    '#altsocial', '#alternativesocialmedia', '#tatulogue', '#tattooartist', '#tattooculture',
  ]);
}
