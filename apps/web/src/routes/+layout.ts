// 정적 사이트: 모든 페이지를 빌드 시점에 미리 만든다.
export const prerender = true;

// 주소를 폴더 모양(/lab/ → lab/index.html)으로 만든다. GitHub Pages 는 /lab 으로 와도 /lab/ 로 넘겨 주므로
// 끝에 / 가 있든 없든 열린다 (이슈 #6).
export const trailingSlash = 'always';
