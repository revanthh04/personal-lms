import Link from 'next/link';

export function Brand({href='/'}: {href?: string}) {
  return <Link className="brand" href={href} aria-label="Personal LMS home"><span className="brand-mark" aria-hidden="true"><i/><i/><i/></span><span>Personal<span className="brand-light"> LMS</span></span></Link>;
}
