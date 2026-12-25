export const redirect = (u) => { throw Object.assign(new Error('NEXT_REDIRECT ' + u), { digest: 'NEXT_REDIRECT' }); };
export const notFound = () => { throw Object.assign(new Error('NEXT_NOT_FOUND'), { digest: 'NEXT_NOT_FOUND' }); };
export const usePathname = () => '/'; export const useRouter = () => ({ push() {}, refresh() {} }); export const useSearchParams = () => new URLSearchParams();
