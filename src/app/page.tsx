import { exploreAwards } from '../procurement/application/explore';
import { findTenderSnapshot } from '../procurement/adapters/findTenderSnapshot';
import { AwardExplorer } from '../procurement/adapters/AwardExplorer';

export const metadata = { title: 'Westminster Unwrapped | Everyday Impact Cards', description: 'Open a Christmas foil card to see what changed in everyday life, who helped, and what the public record can prove.' };

export default function Home() {
  return <AwardExplorer buyers={exploreAwards(findTenderSnapshot)} />;
}
