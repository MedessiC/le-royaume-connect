import Couverture from "@/components/millenium/Couverture";

const TeachingCoverFallback = ({ title, className = "", video }: { title: string; className?: string; video?: boolean }) => (
  <Couverture titre={title} video={video} format="large" className={className} />
);

export default TeachingCoverFallback;
