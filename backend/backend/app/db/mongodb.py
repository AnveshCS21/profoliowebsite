from pymongo import MongoClient

client = MongoClient("mongodb://localhost:27017")
db = client.portfolio

profiles_collection = db.profiles
projects_collection = db.projects
contacts_collection = db.contacts
users_collection = db.users
