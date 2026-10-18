// ui-spec: design-system/dormio/pages/search.md
import AreaLandingPage, {
  generateMetadata as baseGenerateMetadata,
} from '../../../pg-in/[city]/[locality]/page';

export async function generateMetadata(props) {
  const meta = await baseGenerateMetadata(props);
  return {
    ...meta,
    title: meta.title.replace('Best PGs & Hostels', 'Best Student Hostels'),
  };
}

export default AreaLandingPage;
