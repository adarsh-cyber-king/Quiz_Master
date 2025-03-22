from flask import Blueprint, render_template, redirect, url_for, flash, request, jsonify, abort
from flask_login import login_user, logout_user, login_required, current_user
from sqlalchemy import func
from app import db
from models import User, Subject, Chapter, Quiz, Question, Score
from forms import (LoginForm, RegistrationForm, SubjectForm, ChapterForm, 
                  QuizForm, QuestionForm, QuizAttemptForm, SearchForm)
import json
from datetime import datetime, timedelta, date
import random

# Create blueprints
auth_bp = Blueprint('auth', __name__)
admin_bp = Blueprint('admin', __name__)
user_bp = Blueprint('user', __name__)

# Helper functions
def admin_required(f):
    """Decorator to require admin role for routes"""
    @login_required
    def decorated_function(*args, **kwargs):
        if not current_user.is_admin:
            flash('You do not have permission to access this page.')
            return redirect(url_for('auth.index'))
        return f(*args, **kwargs)
    decorated_function.__name__ = f.__name__
    return decorated_function

def get_dashboard_stats():
    """Get statistics for the admin dashboard"""
    total_subjects = Subject.query.count()
    total_chapters = Chapter.query.count()
    total_quizzes = Quiz.query.count()
    total_questions = Question.query.count()
    total_users = User.query.filter_by(is_admin=False).count()
    total_attempts = Score.query.count()
    
    # Average score percent
    avg_score = db.session.query(
        func.avg(
            (Score.total_scored * 100.0) / Score.total_questions
        )
    ).scalar() or 0
    
    # Get quiz attempts by date (last 7 days)
    today = date.today()
    last_week = today - timedelta(days=7)
    
    quiz_attempts_by_date = db.session.query(
        func.date(Score.time_stamp).label('date'),
        func.count(Score.id).label('count')
    ).filter(
        func.date(Score.time_stamp) >= last_week
    ).group_by(
        func.date(Score.time_stamp)
    ).all()
    
    # Format dates for chart
    date_labels = [(today - timedelta(days=i)).strftime('%Y-%m-%d') for i in range(7, -1, -1)]
    
    # Initialize attempt counts with zeros
    attempt_counts = [0] * 8
    
    # Fill in actual attempt counts
    for date_str, count in quiz_attempts_by_date:
        if date_str.strftime('%Y-%m-%d') in date_labels:
            idx = date_labels.index(date_str.strftime('%Y-%m-%d'))
            attempt_counts[idx] = count
    
    return {
        'total_subjects': total_subjects,
        'total_chapters': total_chapters,
        'total_quizzes': total_quizzes,
        'total_questions': total_questions,
        'total_users': total_users,
        'total_attempts': total_attempts,
        'avg_score': round(avg_score, 1),
        'date_labels': date_labels,
        'attempt_counts': attempt_counts
    }

def get_user_stats(user_id):
    """Get statistics for the user dashboard"""
    # Total quizzes attempted by the user
    total_attempts = Score.query.filter_by(user_id=user_id).count()
    
    # Average score
    avg_score = db.session.query(
        func.avg(
            (Score.total_scored * 100.0) / Score.total_questions
        )
    ).filter_by(user_id=user_id).scalar() or 0
    
    # Quiz attempts over time (last 7 days)
    today = date.today()
    last_week = today - timedelta(days=7)
    
    user_attempts_by_date = db.session.query(
        func.date(Score.time_stamp).label('date'),
        func.count(Score.id).label('count')
    ).filter(
        Score.user_id == user_id,
        func.date(Score.time_stamp) >= last_week
    ).group_by(
        func.date(Score.time_stamp)
    ).all()
    
    # Format dates for chart
    date_labels = [(today - timedelta(days=i)).strftime('%Y-%m-%d') for i in range(7, -1, -1)]
    
    # Initialize attempt counts with zeros
    attempt_counts = [0] * 8
    
    # Fill in actual attempt counts
    for date_str, count in user_attempts_by_date:
        if date_str.strftime('%Y-%m-%d') in date_labels:
            idx = date_labels.index(date_str.strftime('%Y-%m-%d'))
            attempt_counts[idx] = count
    
    # Subject-wise performance
    subject_performance = db.session.query(
        Subject.name,
        func.avg((Score.total_scored * 100.0) / Score.total_questions).label('avg_score')
    ).join(
        Chapter, Chapter.subject_id == Subject.id
    ).join(
        Quiz, Quiz.chapter_id == Chapter.id
    ).join(
        Score, Score.quiz_id == Quiz.id
    ).filter(
        Score.user_id == user_id
    ).group_by(
        Subject.id
    ).all()
    
    subject_labels = [item[0] for item in subject_performance]
    subject_scores = [round(item[1], 1) for item in subject_performance]
    
    return {
        'total_attempts': total_attempts,
        'avg_score': round(avg_score, 1),
        'date_labels': date_labels,
        'attempt_counts': attempt_counts,
        'subject_labels': subject_labels,
        'subject_scores': subject_scores
    }


# Auth routes
@auth_bp.route('/')
def index():
    if current_user.is_authenticated:
        if current_user.is_admin:
            return redirect(url_for('admin.dashboard'))
        return redirect(url_for('user.user_dashboard'))
    return render_template('auth/index.html')

@auth_bp.route('/login', methods=['GET', 'POST'])
def login():
    if current_user.is_authenticated:
        return redirect(url_for('auth.index'))
    
    form = LoginForm()
    if form.validate_on_submit():
        user = User.query.filter_by(email=form.email.data).first()
        if user is None or not user.check_password(form.password.data):
            flash('Invalid email or password')
            return redirect(url_for('auth.login'))
        
        login_user(user, remember=form.remember_me.data)
        next_page = request.args.get('next')
        if not next_page or next_page.startswith('/'):
            if user.is_admin:
                next_page = url_for('admin.dashboard')
            else:
                next_page = url_for('user.user_dashboard')
        return redirect(next_page)
    
    return render_template('auth/login.html', title='Sign In', form=form)

@auth_bp.route('/register', methods=['GET', 'POST'])
def register():
    if current_user.is_authenticated:
        return redirect(url_for('auth.index'))
    
    form = RegistrationForm()
    if form.validate_on_submit():
        user = User(
            email=form.email.data,
            username=form.username.data,
            full_name=form.full_name.data,
            qualification=form.qualification.data,
            dob=form.dob.data
        )
        user.set_password(form.password.data)
        db.session.add(user)
        db.session.commit()
        flash('Congratulations, you are now a registered user!')
        return redirect(url_for('auth.login'))
    
    return render_template('auth/register.html', title='Register', form=form)

@auth_bp.route('/logout')
def logout():
    logout_user()
    return redirect(url_for('auth.index'))


# Admin routes
@admin_bp.route('/dashboard')
@admin_required
def dashboard():
    stats = get_dashboard_stats()
    
    # Recent activity: Get the 5 most recent quiz attempts
    recent_scores = Score.query.order_by(Score.time_stamp.desc()).limit(5).all()
    recent_activity = []
    
    for score in recent_scores:
        user = User.query.get(score.user_id)
        quiz = Quiz.query.get(score.quiz_id)
        if user and quiz:
            recent_activity.append({
                'user': user.full_name,
                'quiz': quiz.title,
                'score': f"{score.total_scored}/{score.total_questions}",
                'percentage': score.percentage,
                'time': score.time_stamp
            })
    
    return render_template('admin/dashboard.html', 
                          title='Admin Dashboard', 
                          stats=stats,
                          recent_activity=recent_activity)

@admin_bp.route('/subjects', methods=['GET', 'POST'])
@admin_required
def subjects():
    form = SubjectForm()
    if form.validate_on_submit():
        subject = Subject(
            name=form.name.data,
            description=form.description.data
        )
        db.session.add(subject)
        db.session.commit()
        flash(f'Subject "{subject.name}" has been created!')
        return redirect(url_for('admin.subjects'))
    
    subjects = Subject.query.all()
    return render_template('admin/subjects.html', 
                          title='Manage Subjects', 
                          form=form,
                          subjects=subjects)

@admin_bp.route('/subjects/<int:id>/edit', methods=['GET', 'POST'])
@admin_required
def edit_subject(id):
    subject = Subject.query.get_or_404(id)
    form = SubjectForm(obj=subject)
    
    if form.validate_on_submit():
        subject.name = form.name.data
        subject.description = form.description.data
        db.session.commit()
        flash(f'Subject "{subject.name}" has been updated!')
        return redirect(url_for('admin.subjects'))
    
    return render_template('admin/edit_subject.html', 
                          title='Edit Subject', 
                          form=form,
                          subject=subject)

@admin_bp.route('/subjects/<int:id>/delete', methods=['POST'])
@admin_required
def delete_subject(id):
    subject = Subject.query.get_or_404(id)
    name = subject.name
    
    # Check if there are any dependencies
    if subject.chapters:
        flash(f'Cannot delete subject "{name}" because it has chapters associated with it.')
        return redirect(url_for('admin.subjects'))
    
    db.session.delete(subject)
    db.session.commit()
    flash(f'Subject "{name}" has been deleted!')
    return redirect(url_for('admin.subjects'))

@admin_bp.route('/chapters', methods=['GET', 'POST'])
@admin_required
def chapters():
    form = ChapterForm()
    form.subject_id.choices = [(s.id, s.name) for s in Subject.query.all()]
    
    if form.validate_on_submit():
        chapter = Chapter(
            name=form.name.data,
            description=form.description.data,
            subject_id=form.subject_id.data
        )
        db.session.add(chapter)
        db.session.commit()
        flash(f'Chapter "{chapter.name}" has been created!')
        return redirect(url_for('admin.chapters'))
    
    chapters = Chapter.query.all()
    return render_template('admin/chapters.html', 
                          title='Manage Chapters', 
                          form=form,
                          chapters=chapters)

@admin_bp.route('/chapters/<int:id>/edit', methods=['GET', 'POST'])
@admin_required
def edit_chapter(id):
    chapter = Chapter.query.get_or_404(id)
    form = ChapterForm(obj=chapter)
    form.subject_id.choices = [(s.id, s.name) for s in Subject.query.all()]
    
    if form.validate_on_submit():
        chapter.name = form.name.data
        chapter.description = form.description.data
        chapter.subject_id = form.subject_id.data
        db.session.commit()
        flash(f'Chapter "{chapter.name}" has been updated!')
        return redirect(url_for('admin.chapters'))
    
    return render_template('admin/edit_chapter.html', 
                          title='Edit Chapter', 
                          form=form,
                          chapter=chapter)

@admin_bp.route('/chapters/<int:id>/delete', methods=['POST'])
@admin_required
def delete_chapter(id):
    chapter = Chapter.query.get_or_404(id)
    name = chapter.name
    
    # Check if there are any dependencies
    if chapter.quizzes:
        flash(f'Cannot delete chapter "{name}" because it has quizzes associated with it.')
        return redirect(url_for('admin.chapters'))
    
    db.session.delete(chapter)
    db.session.commit()
    flash(f'Chapter "{name}" has been deleted!')
    return redirect(url_for('admin.chapters'))

@admin_bp.route('/quizzes', methods=['GET', 'POST'])
@admin_required
def quizzes():
    form = QuizForm()
    
    # Populate chapter choices from all chapters
    form.chapter_id.choices = [(c.id, f"{c.name} ({c.subject.name})") 
                               for c in Chapter.query.join(Subject).all()]
    
    if form.validate_on_submit():
        quiz = Quiz(
            title=form.title.data,
            chapter_id=form.chapter_id.data,
            date_of_quiz=form.date_of_quiz.data,
            time_duration=form.time_duration.data,
            remarks=form.remarks.data
        )
        db.session.add(quiz)
        db.session.commit()
        flash(f'Quiz "{quiz.title}" has been created!')
        return redirect(url_for('admin.quizzes'))
    
    quizzes = Quiz.query.order_by(Quiz.date_of_quiz.desc()).all()
    return render_template('admin/quizzes.html', 
                          title='Manage Quizzes', 
                          form=form,
                          quizzes=quizzes)

@admin_bp.route('/quizzes/<int:id>/edit', methods=['GET', 'POST'])
@admin_required
def edit_quiz(id):
    quiz = Quiz.query.get_or_404(id)
    form = QuizForm(obj=quiz)
    
    # Populate chapter choices from all chapters
    form.chapter_id.choices = [(c.id, f"{c.name} ({c.subject.name})") 
                               for c in Chapter.query.join(Subject).all()]
    
    if form.validate_on_submit():
        quiz.title = form.title.data
        quiz.chapter_id = form.chapter_id.data
        quiz.date_of_quiz = form.date_of_quiz.data
        quiz.time_duration = form.time_duration.data
        quiz.remarks = form.remarks.data
        db.session.commit()
        flash(f'Quiz "{quiz.title}" has been updated!')
        return redirect(url_for('admin.quizzes'))
    
    return render_template('admin/edit_quiz.html', 
                          title='Edit Quiz', 
                          form=form,
                          quiz=quiz)

@admin_bp.route('/quizzes/<int:id>/delete', methods=['POST'])
@admin_required
def delete_quiz(id):
    quiz = Quiz.query.get_or_404(id)
    name = quiz.title
    
    # Check if there are any dependencies
    if quiz.scores:
        flash(f'Cannot delete quiz "{name}" because users have already attempted it.')
        return redirect(url_for('admin.quizzes'))
    
    # Delete associated questions first
    Question.query.filter_by(quiz_id=id).delete()
    
    db.session.delete(quiz)
    db.session.commit()
    flash(f'Quiz "{name}" has been deleted!')
    return redirect(url_for('admin.quizzes'))

@admin_bp.route('/quizzes/<int:id>/questions', methods=['GET', 'POST'])
@admin_required
def questions(id):
    quiz = Quiz.query.get_or_404(id)
    form = QuestionForm()
    
    if form.validate_on_submit():
        question = Question(
            quiz_id=id,
            question_text=form.question_text.data,
            option_1=form.option_1.data,
            option_2=form.option_2.data,
            option_3=form.option_3.data,
            option_4=form.option_4.data,
            correct_option=form.correct_option.data
        )
        db.session.add(question)
        db.session.commit()
        flash('Question has been added!')
        return redirect(url_for('admin.questions', id=id))
    
    questions = Question.query.filter_by(quiz_id=id).all()
    return render_template('admin/questions.html', 
                          title=f'Questions for {quiz.title}', 
                          form=form,
                          quiz=quiz,
                          questions=questions)

@admin_bp.route('/questions/<int:id>/edit', methods=['GET', 'POST'])
@admin_required
def edit_question(id):
    question = Question.query.get_or_404(id)
    form = QuestionForm(obj=question)
    
    if form.validate_on_submit():
        question.question_text = form.question_text.data
        question.option_1 = form.option_1.data
        question.option_2 = form.option_2.data
        question.option_3 = form.option_3.data
        question.option_4 = form.option_4.data
        question.correct_option = form.correct_option.data
        db.session.commit()
        flash('Question has been updated!')
        return redirect(url_for('admin.questions', id=question.quiz_id))
    
    return render_template('admin/edit_question.html', 
                          title='Edit Question', 
                          form=form,
                          question=question,
                          quiz=question.quiz)

@admin_bp.route('/questions/<int:id>/delete', methods=['POST'])
@admin_required
def delete_question(id):
    question = Question.query.get_or_404(id)
    quiz_id = question.quiz_id
    
    db.session.delete(question)
    db.session.commit()
    flash('Question has been deleted!')
    return redirect(url_for('admin.questions', id=quiz_id))

@admin_bp.route('/users')
@admin_required
def users():
    users = User.query.filter_by(is_admin=False).all()
    return render_template('admin/users.html', 
                          title='User Management', 
                          users=users)

@admin_bp.route('/user/<int:id>/scores')
@admin_required
def user_scores(id):
    user = User.query.get_or_404(id)
    scores = Score.query.filter_by(user_id=id).order_by(Score.time_stamp.desc()).all()
    
    return render_template('admin/user_scores.html', 
                          title=f'Scores for {user.full_name}', 
                          user=user,
                          scores=scores)


# User routes
@user_bp.route('/dashboard')
@login_required
def user_dashboard():
    if current_user.is_admin:
        return redirect(url_for('admin.dashboard'))
    
    stats = get_user_stats(current_user.id)
    
    # Get recent quizzes the user has taken
    recent_scores = Score.query.filter_by(user_id=current_user.id) \
                        .order_by(Score.time_stamp.desc()).limit(5).all()
    recent_quizzes = []
    
    for score in recent_scores:
        quiz = Quiz.query.get(score.quiz_id)
        if quiz:
            recent_quizzes.append({
                'quiz': quiz.title,
                'score': f"{score.total_scored}/{score.total_questions}",
                'percentage': score.percentage,
                'time': score.time_stamp
            })
    
    # Get available subjects
    subjects = Subject.query.all()
    
    return render_template('user/dashboard.html', 
                          title='My Dashboard', 
                          stats=stats,
                          recent_quizzes=recent_quizzes,
                          subjects=subjects)

@user_bp.route('/subjects/<int:subject_id>/chapters')
@login_required
def subject_chapters(subject_id):
    if current_user.is_admin:
        return redirect(url_for('admin.dashboard'))
    
    subject = Subject.query.get_or_404(subject_id)
    chapters = Chapter.query.filter_by(subject_id=subject_id).all()
    
    return render_template('user/chapters.html', 
                          title=f'Chapters in {subject.name}', 
                          subject=subject,
                          chapters=chapters)

@user_bp.route('/chapters/<int:chapter_id>/quizzes')
@login_required
def chapter_quizzes(chapter_id):
    if current_user.is_admin:
        return redirect(url_for('admin.dashboard'))
    
    chapter = Chapter.query.get_or_404(chapter_id)
    today = date.today()
    
    # Get quizzes that are available today or in the future
    quizzes = Quiz.query.filter_by(chapter_id=chapter_id) \
                 .filter(Quiz.date_of_quiz >= today) \
                 .order_by(Quiz.date_of_quiz).all()
    
    # Also get past quizzes
    past_quizzes = Quiz.query.filter_by(chapter_id=chapter_id) \
                      .filter(Quiz.date_of_quiz < today) \
                      .order_by(Quiz.date_of_quiz.desc()).all()
    
    return render_template('user/quizzes.html', 
                          title=f'Quizzes in {chapter.name}', 
                          chapter=chapter,
                          quizzes=quizzes,
                          past_quizzes=past_quizzes)

@user_bp.route('/quizzes/<int:quiz_id>/attempt', methods=['GET', 'POST'])
@login_required
def attempt_quiz(quiz_id):
    if current_user.is_admin:
        return redirect(url_for('admin.dashboard'))
    
    quiz = Quiz.query.get_or_404(quiz_id)
    
    # Check if the quiz date is valid
    if quiz.date_of_quiz > date.today():
        flash(f'This quiz is scheduled for {quiz.date_of_quiz}. You cannot attempt it yet.')
        return redirect(url_for('user.chapter_quizzes', chapter_id=quiz.chapter_id))
    
    # Check if the user has already attempted this quiz
    existing_attempt = Score.query.filter_by(
        user_id=current_user.id, 
        quiz_id=quiz_id
    ).first()
    
    if existing_attempt:
        flash('You have already attempted this quiz!')
        return redirect(url_for('user.results', score_id=existing_attempt.id))
    
    questions = Question.query.filter_by(quiz_id=quiz_id).all()
    if not questions:
        flash('This quiz has no questions yet!')
        return redirect(url_for('user.chapter_quizzes', chapter_id=quiz.chapter_id))
    
    form = QuizAttemptForm()
    
    if form.validate_on_submit():
        # Process the quiz submission
        total_scored = 0
        answers = {}
        
        for question in questions:
            selected_option = request.form.get(f"question_{question.id}")
            if selected_option and int(selected_option) == question.correct_option:
                total_scored += 1
            
            answers[str(question.id)] = selected_option
        
        # Save the score
        score = Score(
            quiz_id=quiz_id,
            user_id=current_user.id,
            total_scored=total_scored,
            total_questions=len(questions),
            answers=json.dumps(answers)
        )
        db.session.add(score)
        db.session.commit()
        
        flash('Your quiz has been submitted successfully!')
        return redirect(url_for('user.results', score_id=score.id))
    
    # Randomize the order of questions for the quiz
    random.shuffle(questions)
    
    return render_template('user/take_quiz.html', 
                          title=f'Attempt Quiz: {quiz.title}', 
                          quiz=quiz,
                          questions=questions,
                          form=form)

@user_bp.route('/results/<int:score_id>')
@login_required
def results(score_id):
    if current_user.is_admin:
        return redirect(url_for('admin.dashboard'))
    
    score = Score.query.get_or_404(score_id)
    
    # Ensure the user can only see their own results
    if score.user_id != current_user.id:
        flash('You are not authorized to view this page.')
        return redirect(url_for('user.user_dashboard'))
    
    quiz = Quiz.query.get(score.quiz_id)
    if not quiz:
        flash('Quiz not found!')
        return redirect(url_for('user.user_dashboard'))
    
    questions = Question.query.filter_by(quiz_id=quiz.id).all()
    
    # If the user has selected answers, parse them
    user_answers = {}
    if score.answers:
        user_answers = json.loads(score.answers)
    
    return render_template('user/results.html', 
                          title=f'Quiz Results: {quiz.title}', 
                          quiz=quiz,
                          score=score,
                          questions=questions,
                          user_answers=user_answers)

@user_bp.route('/scores')
@login_required
def user_scores():
    if current_user.is_admin:
        return redirect(url_for('admin.dashboard'))
    
    scores = Score.query.filter_by(user_id=current_user.id) \
                .order_by(Score.time_stamp.desc()).all()
    
    return render_template('user/scores.html', 
                          title='My Quiz Scores', 
                          scores=scores)

# API routes
@admin_bp.route('/api/subjects')
@admin_required
def api_subjects():
    subjects = Subject.query.all()
    return jsonify([{
        'id': subject.id,
        'name': subject.name,
        'chapters': len(subject.chapters)
    } for subject in subjects])

@admin_bp.route('/api/chapters/<int:subject_id>')
@admin_required
def api_chapters(subject_id):
    chapters = Chapter.query.filter_by(subject_id=subject_id).all()
    return jsonify([{
        'id': chapter.id,
        'name': chapter.name,
        'quizzes': len(chapter.quizzes)
    } for chapter in chapters])

@admin_bp.route('/api/dashboard/stats')
@admin_required
def api_dashboard_stats():
    stats = get_dashboard_stats()
    return jsonify(stats)

@user_bp.route('/api/user/stats')
@login_required
def api_user_stats():
    if current_user.is_admin:
        return jsonify({'error': 'Not authorized'}), 403
    
    stats = get_user_stats(current_user.id)
    return jsonify(stats)