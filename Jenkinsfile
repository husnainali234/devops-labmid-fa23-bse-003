pipeline {
    agent any

    triggers { githubPush() }

    options {
        disableConcurrentBuilds()
        timestamps()
    }

    environment {
        IMAGE_TAG = "${env.GIT_COMMIT}"
        TEST_RUN = "portal-test-run-${env.BUILD_NUMBER}"
        TEST_COMPOSE = "portal-test-compose-${env.BUILD_NUMBER}"
    }

    stages {
        stage('Docker versions') {
            steps {
                sh 'docker version'
                sh 'docker compose version'
            }
        }

        stage('Build') {
            steps {
                sh 'docker build -t portal:$IMAGE_TAG .'
            }
        }

        stage('Test with Docker') {
            steps {
                sh '''
                    docker run --name $TEST_RUN portal:$IMAGE_TAG \
                        node --test --test-reporter=spec --test-reporter-destination=stdout --test-reporter=junit --test-reporter-destination=/tmp/results.xml tests/submissions.test.js
                '''
            }
            post {
                always {
                    sh 'docker cp $TEST_RUN:/tmp/results.xml results-docker.xml || true'
                }
            }
        }

        stage('Test with Compose') {
            steps {
                sh 'docker compose run --name $TEST_COMPOSE test'
            }
            post {
                always {
                    sh 'docker cp $TEST_COMPOSE:/tmp/results.xml results-compose.xml || true'
                }
            }
        }

        // Bonus: image registry
        stage('Push image') {
            steps {
                withCredentials([usernamePassword(credentialsId: 'dockerhub',
                        usernameVariable: 'DH_USER', passwordVariable: 'DH_TOKEN')]) {
                    sh '''
                        export DOCKER_CONFIG="$(mktemp -d)"
                        trap 'rm -rf "$DOCKER_CONFIG"' EXIT
                        echo "$DH_TOKEN" | docker login -u "$DH_USER" --password-stdin
                        docker tag portal:$IMAGE_TAG "$DH_USER/assignment-portal:$IMAGE_TAG"
                        docker push "$DH_USER/assignment-portal:$IMAGE_TAG"
                    '''
                }
            }
        }

        stage('Deploy') {
            steps {
                sh 'docker compose up -d --no-build portal'
            }
        }

        // Bonus: health-checked deployment
        stage('Health check') {
            steps {
                sh '''
                    for i in $(seq 1 30); do
                        id=$(docker compose ps -q portal)
                        status=$(docker inspect -f '{{.State.Health.Status}}' "$id" || echo missing)
                        echo "Attempt $i: $status"
                        if [ "$status" = "healthy" ]; then
                            curl -fsS http://host.docker.internal:5000/health
                            exit 0
                        fi
                        sleep 3
                    done
                    docker compose logs portal
                    exit 1
                '''
            }
        }
    }

    post {
        always {
            junit allowEmptyResults: true, testResults: 'results-*.xml'
            sh 'docker rm -f $TEST_RUN $TEST_COMPOSE >/dev/null 2>&1 || true'
            sh 'rm -f results-*.xml'
        }
    }
}
