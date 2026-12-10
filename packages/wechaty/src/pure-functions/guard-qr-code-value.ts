/**
 *   Wechaty Chatbot SDK - https://github.com/wechaty/wechaty
 *
 *   @copyright 2016 Huan LI (李卓桓) <https://github.com/huan>, and
 *                   Wechaty Contributors <https://github.com/wechaty>.
 *
 *   Licensed under the Apache License, Version 2.0 (the "License");
 *   you may not use this file except in compliance with the License.
 *   You may obtain a copy of the License at
 *
 *       http://www.apache.org/licenses/LICENSE-2.0
 *
 *   Unless required by applicable law or agreed to in writing, software
 *   distributed under the License is distributed on an "AS IS" BASIS,
 *   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 *   See the License for the specific language governing permissions and
 *   limitations under the License.
 *
 */
import { Code, GError } from 'gerror'

const MAX_LEN = 7089

/**
 * Returns a QR code value from the puppet unchanged, after checking it fits in
 * a QR code. Throws `INTERNAL` when it does not: the puppet broke its contract,
 * usually by returning an image as base64 instead of the code's text.
 */
export function guardQrCodeValue (value: string): string {
  if (value.length > MAX_LEN) {
    throw new GError('QR Code Value is larger than the max len. Did you return the image base64 text by mistake? See: https://github.com/wechaty/wechaty/issues/1889', { code: Code.Internal })
  }
  return value
}
