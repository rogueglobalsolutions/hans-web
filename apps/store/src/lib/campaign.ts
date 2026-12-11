/**
 * Campaign photos (2400px WebP copies of the brand shoots). Imported statically so next/image
 * gets their size and a tiny blur placeholder: each photo fades up from its own colours instead
 * of popping in over an empty box.
 */
import kit from '../../public/campaign/kit.webp'
import mintFix from '../../public/campaign/mint-fix.webp'
import mintLine from '../../public/campaign/mint-line.webp'

import fixPair from '../../public/campaign/fix-pair.webp'
import signup from '../../public/campaign/signup.webp'
export const campaign = { kit, mintFix, mintLine, fixPair, signup }
