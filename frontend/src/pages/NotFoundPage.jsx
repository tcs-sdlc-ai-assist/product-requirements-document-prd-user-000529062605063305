import { Link } from 'react-router-dom';
import Button from '../components/ui/Button';

function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="text-center">
        <p className="text-6xl font-bold text-foreground-muted">404</p>
        <h1 className="mt-4 text-2xl font-semibold text-foreground">
          Page Not Found
        </h1>
        <p className="mt-2 text-sm text-foreground-muted">
          The page you are looking for does not exist.
        </p>
        <div className="mt-6">
          <Link to="/dashboard">
            <Button variant="primary" size="md">
              Go to Dashboard
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default NotFoundPage;
