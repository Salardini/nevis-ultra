"""Utility script to assign custom role claims to Firebase users."""
import argparse
import firebase_admin
from firebase_admin import auth, credentials


def parse_args():
  parser = argparse.ArgumentParser(description='Set Firebase custom claims for Nevis roles')
  parser.add_argument('--email', required=True, help='Firebase user email')
  parser.add_argument('--role', required=True, choices=['admin', 'clinician', 'viewer'])
  parser.add_argument('--credentials', help='Path to service account key')
  return parser.parse_args()


def main():
  args = parse_args()
  if not firebase_admin._apps:
    if args.credentials:
      firebase_admin.initialize_app(credentials.Certificate(args.credentials))
    else:
      firebase_admin.initialize_app()

  user = auth.get_user_by_email(args.email)
  auth.set_custom_user_claims(user.uid, {'role': args.role})
  print(f'Set role {args.role} for {args.email}')


if __name__ == '__main__':
  main()
