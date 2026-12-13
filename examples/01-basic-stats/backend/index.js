export default function ({ kind, contribution, input }) {
  if (kind !== 'action' || contribution !== 'reading.stats') throw new Error('invalid_action');
  const text = input?.text;
  if (typeof text !== 'string' || !text.trim() || [...text].length > 8000 || Object.keys(input).length !== 1) {
    throw new Error('invalid_input');
  }

  const han = (text.match(/\p{Script=Han}/gu) || []).length;
  const words = (text.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g) || []).length;
  const paragraphs = text.split(/\r\n?|\n/).filter(line => line.trim()).length;
  // 每分钟 300 个汉字或 200 个英文单词，合计后向上取整到秒。
  const seconds = Math.ceil((han * 2 + words * 3) / 10);
  return { han, words, paragraphs, seconds };
}
